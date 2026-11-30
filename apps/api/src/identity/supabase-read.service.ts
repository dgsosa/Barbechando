import { Inject, Injectable, HttpStatus } from "@nestjs/common";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Request } from "express";
import {
  ESTADOS_FACTURACION,
  type CatalogosResponse,
  type Campo,
  type Cultivo,
  type Insumo,
  type Labor,
  type MeResponse,
  type OrdenDetalle,
  type OrdenInsumo,
  type OrdenLoteRef,
  type Paginated,
  type Rol,
  type TipoInsumo,
  type Uuid,
} from "@barbechando/contracts";
import { apiError } from "../common/api-error";
import { decodeCursor, encodeCursor } from "../common/cursor";
import type { VerifiedIdentity } from "../auth/jwt-auth.guard";

export const SUPABASE_USER_CLIENT_FACTORY = Symbol("SUPABASE_USER_CLIENT_FACTORY");

export type SupabaseUserClientFactory = (
  url: string,
  anonKey: string,
  accessToken: string,
) => SupabaseClient;

type AuthenticatedRequest = Request & { identity?: VerifiedIdentity };
type DbError = { message: string; code?: string };
type DbResult<T> = { data: T | null; error: DbError | null };
type DbRow = Record<string, unknown>;
type AccessContext = {
  client: SupabaseClient;
  userId: Uuid;
  email: string | null;
  rol: Rol;
  clienteId: Uuid | null;
  assignedFieldIds: string[] | null;
};

const PAGE_SIZE = 500;
const MAX_CATALOG_ROWS = 10_000;
const ORDER_SELECT = [
  "id",
  "numero_orden",
  "fecha",
  "campana",
  "campo_id",
  "cultivo_id",
  "labor_id",
  "superficie_ha",
  "superficie_producto_ha",
  "estado_facturacion",
  "observaciones",
  "variedad",
  "campos(nombre)",
  "cultivos(nombre)",
  "labores(nombre)",
  "orden_lotes(lote_id,lotes(nombre))",
  "insumos_ordenes(insumo_id,dosis,insumos(nombre,unidad_medida))",
].join(",");

const ROLE_ALIASES: Record<string, Rol> = {
  cliente: "cliente",
  operador: "operador",
  consulta: "consulta",
  lectura: "consulta",
  admin: "admin",
  central: "admin",
};

@Injectable()
export class SupabaseReadService {
  constructor(
    @Inject(SUPABASE_USER_CLIENT_FACTORY)
    private readonly createUserClient: SupabaseUserClientFactory,
  ) {}

  async me(request: AuthenticatedRequest): Promise<MeResponse> {
    const access = await this.resolveAccess(request);
    return {
      userId: access.userId,
      email: access.email,
      rol: access.rol,
      clienteId: access.clienteId,
    };
  }

  async catalogos(campana: string, request: AuthenticatedRequest): Promise<CatalogosResponse> {
    const access = await this.resolveAccess(request);
    const fields = await this.accessibleFields(access);
    const fieldIds = fields.map((field) => idString(field.id));

    const [campanas, lotes, cultivos, labores, tiposInsumo, insumos] = await Promise.all([
      this.readAll<DbRow>("campanas", (from, to) => access.client
        .from("campanas")
        .select("nombre")
        .order("nombre")
        .range(from, to)),
      this.readLotes(access.client, fieldIds),
      this.readAll<DbRow>("cultivos", (from, to) => access.client
        .from("cultivos")
        .select("id,nombre")
        .order("nombre")
        .order("id")
        .range(from, to)),
      this.readAll<DbRow>("labores", (from, to) => access.client
        .from("labores")
        .select("id,nombre,requiere_insumos")
        .order("nombre")
        .order("id")
        .range(from, to)),
      this.readAll<DbRow>("tipos_insumo", (from, to) => access.client
        .from("tipos_insumo")
        .select("id,nombre")
        .order("nombre")
        .order("id")
        .range(from, to)),
      this.readAll<DbRow>("insumos", (from, to) => access.client
        .from("insumos")
        .select("id,nombre,unidad_medida,tipo_insumo_id")
        .order("nombre")
        .order("id")
        .range(from, to)),
    ]);

    const campaignNames = uniqueStrings(campanas
      .map((row) => nullableString(row.nombre))
      .filter(isString));
    if (campaignNames.some((value) => !/^\d{4}-\d{4}$/.test(value))) {
      throw apiError("SERVICE_UNAVAILABLE", "El catálogo de campañas no coincide con el contrato I1", HttpStatus.SERVICE_UNAVAILABLE, [
        { field: "campanas.nombre", message: "Se esperaba el formato AAAA-AAAA" },
      ], "req_supabase_campaign_shape");
    }

    return {
      campana,
      campanas: campaignNames,
      campos: fields.map(mapCampo),
      lotes,
      cultivos: cultivos.map(mapCultivo),
      labores: labores.map(mapLabor),
      tiposInsumo: tiposInsumo.map(mapTipoInsumo),
      insumos: insumos.map(mapInsumo),
    };
  }

  async ordenes(
    campana: string,
    campoId: string | undefined,
    cursor: string | undefined,
    limit: number,
    request: AuthenticatedRequest,
  ): Promise<Paginated<OrdenDetalle>> {
    const access = await this.resolveAccess(request);
    const fields = await this.accessibleFields(access);
    const fieldIds = fields.map((field) => idString(field.id));

    if (campoId && !fieldIds.includes(campoId)) {
      throw apiError("NOT_FOUND", "Recurso no encontrado", HttpStatus.NOT_FOUND, [], "req_orden_field_not_found");
    }
    if (fieldIds.length === 0) return { items: [], nextCursor: null };

    const cursorId = cursor ? decodeCursor(cursor) : null;
    if (cursor && !cursorId) {
      throw apiError("VALIDATION_ERROR", "Cursor no válido", HttpStatus.UNPROCESSABLE_ENTITY, [
        { field: "cursor", message: "Cursor opaco no válido" },
      ], "req_orden_cursor_invalid");
    }

    let query = access.client
      .from("ordenes")
      .select(ORDER_SELECT)
      .eq("campana", campana)
      .in("campo_id", fieldIds);
    if (campoId) query = query.eq("campo_id", campoId);
    if (cursorId) query = query.lt("id", cursorId);

    const { data, error } = await query
      .order("id", { ascending: false })
      .limit(limit + 1);
    if (error) this.throwReadError("ordenes", error);

    const rows = asRows(data);
    const hasNext = rows.length > limit;
    const items = rows.slice(0, limit).map(mapOrden);
    const lastId = items.at(-1)?.id;
    return {
      items,
      nextCursor: hasNext && lastId ? encodeCursor(lastId) : null,
    };
  }

  async ordenDetalle(id: string, request: AuthenticatedRequest): Promise<OrdenDetalle> {
    const access = await this.resolveAccess(request);
    const fields = await this.accessibleFields(access);
    const fieldIds = fields.map((field) => idString(field.id));
    if (fieldIds.length === 0) {
      throw apiError("NOT_FOUND", "Recurso no encontrado", HttpStatus.NOT_FOUND, [], "req_orden_not_found");
    }

    const { data, error } = await access.client
      .from("ordenes")
      .select(ORDER_SELECT)
      .eq("id", id)
      .in("campo_id", fieldIds)
      .maybeSingle();
    if (error) this.throwReadError("ordenes", error);
    if (!data) {
      throw apiError("NOT_FOUND", "Recurso no encontrado", HttpStatus.NOT_FOUND, [], "req_orden_not_found");
    }
    return mapOrden(data as unknown as DbRow);
  }

  private async resolveAccess(request: AuthenticatedRequest): Promise<AccessContext> {
    const identity = request.identity;
    const authorization = request.headers.authorization;
    if (!identity || typeof authorization !== "string" || !authorization.startsWith("Bearer ")) {
      throw apiError("UNAUTHENTICATED", "Sesión no válida o vencida", HttpStatus.UNAUTHORIZED, [], "req_identity_missing");
    }

    const url = process.env.SUPABASE_URL?.trim();
    const anonKey = process.env.SUPABASE_ANON_KEY?.trim();
    if (!url || !anonKey) {
      throw apiError("SERVICE_UNAVAILABLE", "Lecturas de Supabase no configuradas", HttpStatus.SERVICE_UNAVAILABLE, [
        { field: !url ? "SUPABASE_URL" : "SUPABASE_ANON_KEY", message: "Configurar el entorno de Supabase" },
      ], "req_supabase_read_config_missing");
    }

    let client: SupabaseClient;
    try {
      client = this.createUserClient(url, anonKey, authorization.slice(7).trim());
    } catch {
      throw apiError("SERVICE_UNAVAILABLE", "No se pudo inicializar la conexión de lectura", HttpStatus.SERVICE_UNAVAILABLE, [], "req_supabase_client_init");
    }

    const { data: profile, error: profileError } = await client
      .from("perfiles")
      .select("rol")
      .eq("id", identity.userId)
      .maybeSingle();
    if (profileError) this.throwReadError("perfiles", profileError);

    const roleValue = typeof profile?.rol === "string" ? profile.rol.toLowerCase() : "";
    const rol = ROLE_ALIASES[roleValue];
    if (!rol) {
      throw apiError("FORBIDDEN", "El usuario no tiene un rol habilitado", HttpStatus.FORBIDDEN, [], "req_role_not_authorized");
    }

    if (rol === "admin") {
      return { client, userId: identity.userId, email: identity.email, rol, clienteId: null, assignedFieldIds: null };
    }
    if (rol === "cliente") {
      return { client, userId: identity.userId, email: identity.email, rol, clienteId: identity.userId, assignedFieldIds: null };
    }

    const { data: membership, error: membershipError } = await client
      .from("cliente_operadores")
      .select("cliente_id")
      .eq("operador_id", identity.userId)
      .maybeSingle();
    if (membershipError) this.throwReadError("cliente_operadores", membershipError);
    if (!membership || membership.cliente_id === null || membership.cliente_id === undefined) {
      throw apiError("FORBIDDEN", "El usuario no está asociado a un cliente", HttpStatus.FORBIDDEN, [], "req_client_membership_missing");
    }

    const clienteId = idString(membership.cliente_id);
    const { data: assignments, error: assignmentError } = await client
      .from("usuario_campos")
      .select("campo_id")
      .eq("user_id", identity.userId);
    if (assignmentError) this.throwReadError("usuario_campos", assignmentError);

    const assignedFieldIds = asRows(assignments)
      .map((assignment) => nullableString(assignment.campo_id))
      .filter(isString);
    return { client, userId: identity.userId, email: identity.email, rol, clienteId, assignedFieldIds };
  }

  private async accessibleFields(access: AccessContext): Promise<DbRow[]> {
    if ((access.rol === "operador" || access.rol === "consulta") && access.assignedFieldIds?.length === 0) {
      return [];
    }

    return this.readAll<DbRow>("campos", (from, to) => {
      let query = access.client
        .from("campos")
        .select("id,nombre,firma,deposito_id")
        .order("nombre")
        .order("id");
      if (access.rol === "cliente" && access.clienteId) {
        query = query.eq("cliente_id", access.clienteId);
      } else if ((access.rol === "operador" || access.rol === "consulta") && access.assignedFieldIds) {
        query = query.eq("cliente_id", access.clienteId).in("id", access.assignedFieldIds);
      }
      return query.range(from, to);
    });
  }

  private async readLotes(client: SupabaseClient, fieldIds: string[]): Promise<CatalogosResponse["lotes"]> {
    if (fieldIds.length === 0) return [];
    const rows = await this.readAll<DbRow>("lotes", (from, to) => client
      .from("lotes")
      .select("id,nombre,campo_id,superficie_ha")
      .in("campo_id", fieldIds)
      .order("nombre")
      .order("id")
      .range(from, to));
    return rows.map((row) => ({
      id: idString(row.id),
      nombre: stringValue(row.nombre),
      campoId: idString(row.campo_id),
      superficieHa: decimalString(row.superficie_ha),
    }));
  }

  private async readAll<T extends DbRow>(
    table: string,
    queryForPage: (from: number, to: number) => PromiseLike<DbResult<T[]>>,
  ): Promise<T[]> {
    const rows: T[] = [];
    for (let from = 0; from <= MAX_CATALOG_ROWS; from += PAGE_SIZE) {
      const { data, error } = await queryForPage(from, from + PAGE_SIZE - 1);
      if (error) this.throwReadError(table, error);
      const page = data ?? [];
      if (from === MAX_CATALOG_ROWS) {
        if (page.length > 0) {
          throw apiError("SERVICE_UNAVAILABLE", "El catálogo supera el límite de lectura paginada", HttpStatus.SERVICE_UNAVAILABLE, [
            { field: table, message: "Reducir el alcance o paginar el recurso" },
          ], "req_supabase_catalog_limit");
        }
        return rows;
      }
      rows.push(...page);
      if (page.length < PAGE_SIZE) return rows;
    }

    throw apiError("SERVICE_UNAVAILABLE", "El catálogo supera el límite de lectura paginada", HttpStatus.SERVICE_UNAVAILABLE, [
      { field: table, message: "Reducir el alcance o paginar el recurso" },
    ], "req_supabase_catalog_limit");
  }

  private throwReadError(table: string, error: DbError): never {
    const forbidden = error.code === "42501";
    throw apiError(forbidden ? "FORBIDDEN" : "SERVICE_UNAVAILABLE", forbidden
      ? "Sin permiso para consultar estos datos"
      : "No se pudieron leer los datos autorizados de Supabase", forbidden ? HttpStatus.FORBIDDEN : HttpStatus.SERVICE_UNAVAILABLE, [
      { field: table, message: "Falló la consulta de lectura" },
    ], `req_supabase_read_${table}`);
  }
}

function mapCampo(row: DbRow): Campo {
  return {
    id: idString(row.id),
    nombre: stringValue(row.nombre),
    firma: stringValue(row.firma),
    depositoId: nullableString(row.deposito_id),
  };
}

function mapCultivo(row: DbRow): Cultivo {
  return { id: idString(row.id), nombre: stringValue(row.nombre) };
}

function mapLabor(row: DbRow): Labor {
  if (typeof row.requiere_insumos !== "boolean") {
    throw apiError("SERVICE_UNAVAILABLE", "Una labor tiene datos incompatibles con el contrato I1", HttpStatus.SERVICE_UNAVAILABLE, [
      { field: "requiere_insumos", message: "Se esperaba un valor booleano" },
    ], "req_supabase_labor_shape");
  }
  return {
    id: idString(row.id),
    nombre: stringValue(row.nombre),
    requiereInsumos: row.requiere_insumos,
  };
}

function mapTipoInsumo(row: DbRow): TipoInsumo {
  return { id: idString(row.id), nombre: stringValue(row.nombre) };
}

function mapInsumo(row: DbRow): Insumo {
  return {
    id: idString(row.id),
    nombre: stringValue(row.nombre),
    unidadMedida: nullableString(row.unidad_medida),
    tipoInsumoId: nullableString(row.tipo_insumo_id),
  };
}

function mapOrden(row: DbRow): OrdenDetalle {
  const estado = nullableString(row.estado_facturacion);
  if (!estado || !ESTADOS_FACTURACION.includes(estado as (typeof ESTADOS_FACTURACION)[number])) {
    throw apiError("SERVICE_UNAVAILABLE", "El estado de una orden no coincide con el contrato I1", HttpStatus.SERVICE_UNAVAILABLE, [
      { field: "estado_facturacion", message: "Revisar el catálogo de estados" },
    ], "req_supabase_order_state_mismatch");
  }

  const campo = asRecord(row.campos);
  const cultivo = asRecord(row.cultivos);
  const labor = asRecord(row.labores);
  const orderLots = Array.isArray(row.orden_lotes) ? row.orden_lotes : [];
  const orderInputs = Array.isArray(row.insumos_ordenes) ? row.insumos_ordenes : [];

  return {
    id: idString(row.id),
    numeroOrden: numberOrNull(row.numero_orden),
    fecha: nullableString(row.fecha),
    campana: stringValue(row.campana),
    campoId: nullableString(row.campo_id),
    campoNombre: nullableString(campo?.nombre),
    cultivoId: nullableString(row.cultivo_id),
    cultivoNombre: nullableString(cultivo?.nombre),
    laborId: nullableString(row.labor_id),
    laborNombre: nullableString(labor?.nombre),
    superficieHa: decimalString(row.superficie_ha),
    superficieProductoHa: decimalString(row.superficie_producto_ha),
    estadoFacturacion: estado as OrdenDetalle["estadoFacturacion"],
    observaciones: nullableString(row.observaciones),
    variedad: nullableString(row.variedad),
    lotes: orderLots.map((item) => {
      const relation = asRecord(item);
      const lote = asRecord(relation?.lotes);
      return { loteId: idString(relation?.lote_id), nombre: stringValue(lote?.nombre) } satisfies OrdenLoteRef;
    }),
    insumos: orderInputs.map((item) => {
      const relation = asRecord(item);
      const insumo = asRecord(relation?.insumos);
      return {
        insumoId: idString(relation?.insumo_id),
        nombre: stringValue(insumo?.nombre),
        unidadMedida: nullableString(insumo?.unidad_medida),
        dosis: requiredDecimal(relation?.dosis),
      } satisfies OrdenInsumo;
    }),
  };
}

function asRows(value: unknown): DbRow[] {
  return Array.isArray(value) ? value.filter(isRecord) : [];
}

function asRecord(value: unknown): DbRow | null {
  if (Array.isArray(value)) return asRecord(value[0]);
  return isRecord(value) ? value : null;
}

function isRecord(value: unknown): value is DbRow {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isString(value: string | null): value is string {
  return value !== null;
}

function stringValue(value: unknown): string {
  if (typeof value === "string" || typeof value === "number") return String(value);
  throw apiError("SERVICE_UNAVAILABLE", "La respuesta de Supabase no coincide con el contrato I1", HttpStatus.SERVICE_UNAVAILABLE, [], "req_supabase_data_shape");
}

function nullableString(value: unknown): string | null {
  if (value === null || value === undefined) return null;
  return stringValue(value);
}

function idString(value: unknown): string {
  return stringValue(value);
}

function decimalString(value: unknown): string | null {
  if (value === null || value === undefined) return null;
  return stringValue(value);
}

function requiredDecimal(value: unknown): string {
  if (value === null || value === undefined) {
    throw apiError("SERVICE_UNAVAILABLE", "Una dosis requerida no está disponible", HttpStatus.SERVICE_UNAVAILABLE, [], "req_supabase_dose_missing");
  }
  return stringValue(value);
}

function numberOrNull(value: unknown): number | null {
  if (value === null || value === undefined) return null;
  const parsed = Number(value);
  if (!Number.isSafeInteger(parsed)) {
    throw apiError("SERVICE_UNAVAILABLE", "El número de orden no coincide con el contrato I1", HttpStatus.SERVICE_UNAVAILABLE, [], "req_supabase_order_number_shape");
  }
  return parsed;
}

function uniqueStrings(values: string[]): string[] {
  return [...new Set(values)];
}
