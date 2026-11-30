import { afterEach, describe, expect, it, vi } from "vitest";
import type { SupabaseClient } from "@supabase/supabase-js";
import { SupabaseReadService, type SupabaseUserClientFactory } from "../src/identity/supabase-read.service";

type TestRow = Record<string, unknown>;
type Filter = { kind: "eq" | "in" | "lt"; column: string; value: unknown };
type QueryCall = { table: string; columns: string | null; filters: Filter[] };

function makeClient(dataByTable: Record<string, unknown>, calls: QueryCall[]): SupabaseClient {
  return {
    from(table: string) {
      const call: QueryCall = { table, columns: null, filters: [] };
      calls.push(call);
      let ordering: { column: string; ascending: boolean } | null = null;
      let range: [number, number] | null = null;
      let limit: number | null = null;

      const rows = (): TestRow[] => {
        const source = dataByTable[table];
        let result = Array.isArray(source)
          ? source.filter((item): item is TestRow => typeof item === "object" && item !== null)
          : typeof source === "object" && source !== null ? [source as TestRow] : [];

        for (const filter of call.filters) {
          if (filter.kind === "eq") {
            result = result.filter((row) => String(row[filter.column]) === String(filter.value));
          } else if (filter.kind === "in") {
            const values = filter.value as unknown[];
            result = result.filter((row) => values.some((value) => String(row[filter.column]) === String(value)));
          } else if (filter.kind === "lt") {
            result = result.filter((row) => BigInt(String(row[filter.column])) < BigInt(String(filter.value)));
          }
        }

        if (ordering) {
          const { column, ascending } = ordering;
          result = [...result].sort((a, b) => {
            const left = String(a[column] ?? "");
            const right = String(b[column] ?? "");
            const comparison = /^\d+$/.test(left) && /^\d+$/.test(right)
              ? (BigInt(left) < BigInt(right) ? -1 : BigInt(left) > BigInt(right) ? 1 : 0)
              : left.localeCompare(right);
            return ascending ? comparison : -comparison;
          });
        }
        if (range) result = result.slice(range[0], range[1] + 1);
        if (limit !== null) result = result.slice(0, limit);
        return result;
      };

      const builder = {
        select(columns: string) { call.columns = columns; return builder; },
        eq(column: string, value: unknown) { call.filters.push({ kind: "eq", column, value }); return builder; },
        in(column: string, value: unknown[]) { call.filters.push({ kind: "in", column, value }); return builder; },
        lt(column: string, value: unknown) { call.filters.push({ kind: "lt", column, value }); return builder; },
        order(column: string, options?: { ascending?: boolean }) { ordering = { column, ascending: options?.ascending ?? true }; return builder; },
        range(from: number, to: number) { range = [from, to]; return builder; },
        limit(value: number) { limit = value; return builder; },
        maybeSingle() { return Promise.resolve({ data: rows()[0] ?? null, error: null }); },
        then(onFulfilled: (value: unknown) => unknown, onRejected?: (reason: unknown) => unknown) {
          return Promise.resolve({ data: rows(), error: null }).then(onFulfilled, onRejected);
        },
      };
      return builder;
    },
  } as unknown as SupabaseClient;
}

function requestWithIdentity(userId: string, roleEmail: string | null = "user@example.test") {
  return {
    headers: { authorization: "Bearer unit-test-token" },
    identity: { userId, email: roleEmail, issuer: "unit-test", subject: userId },
  } as never;
}

function setSupabaseEnv(): () => void {
  const previousUrl = process.env.SUPABASE_URL;
  const previousKey = process.env.SUPABASE_ANON_KEY;
  process.env.SUPABASE_URL = "https://unit-test.supabase.co";
  process.env.SUPABASE_ANON_KEY = "unit-test-publishable-key";
  return () => {
    if (previousUrl === undefined) delete process.env.SUPABASE_URL;
    else process.env.SUPABASE_URL = previousUrl;
    if (previousKey === undefined) delete process.env.SUPABASE_ANON_KEY;
    else process.env.SUPABASE_ANON_KEY = previousKey;
  };
}

const CLIENT_A = "11111111-1111-4111-8111-111111111111";
const USER_OPERATOR = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";

describe("SupabaseReadService", () => {
  let restoreEnv = () => undefined;

  afterEach(() => {
    restoreEnv();
    vi.restoreAllMocks();
  });

  it("limita catálogos y lotes a los campos asignados del cliente del operador", async () => {
    restoreEnv = setSupabaseEnv();
    const calls: QueryCall[] = [];
    const client = makeClient({
      perfiles: { id: USER_OPERATOR, rol: "operador" },
      cliente_operadores: { cliente_id: CLIENT_A, operador_id: USER_OPERATOR },
      usuario_campos: [{ user_id: USER_OPERATOR, campo_id: "1001" }],
      campos: [
        { id: "1001", nombre: "Asignado", firma: "Finca A", deposito_id: "5001", cliente_id: CLIENT_A },
        { id: "1002", nombre: "No asignado", firma: "Finca A", deposito_id: "5001", cliente_id: CLIENT_A },
        { id: "2001", nombre: "Otro cliente", firma: "Finca B", deposito_id: "5002", cliente_id: "22222222-2222-4222-8222-222222222222" },
      ],
      lotes: [
        { id: "2001", nombre: "Lote autorizado", campo_id: "1001", superficie_ha: "10.00" },
        { id: "2002", nombre: "Lote no asignado", campo_id: "1002", superficie_ha: "20.00" },
      ],
      campanas: [{ nombre: "2026-2027" }, { nombre: "2025-2026" }],
      cultivos: [{ id: "3001", nombre: "Soja" }],
      labores: [{ id: "4001", nombre: "Siembra", requiere_insumos: true }],
      tipos_insumo: [{ id: "7001", nombre: "Herbicida" }],
      insumos: [{ id: "6001", nombre: "Insumo", unidad_medida: "l/ha", tipo_insumo_id: "7001" }],
    }, calls);
    const factory: SupabaseUserClientFactory = () => client;
    const service = new SupabaseReadService(factory);

    const result = await service.catalogos("2026-2027", requestWithIdentity(USER_OPERATOR));

    expect(result.campos.map((field) => field.id)).toEqual(["1001"]);
    expect(result.lotes.map((lote) => lote.id)).toEqual(["2001"]);
    expect(result.campanas).toEqual(["2025-2026", "2026-2027"]);
    expect(calls.find((call) => call.table === "campos")?.filters).toEqual([
      { kind: "eq", column: "cliente_id", value: CLIENT_A },
      { kind: "in", column: "id", value: ["1001"] },
    ]);
  });

  it("limita al usuario principal a todos los campos de su propio cliente", async () => {
    restoreEnv = setSupabaseEnv();
    const calls: QueryCall[] = [];
    const client = makeClient({
      perfiles: { id: CLIENT_A, rol: "cliente" },
      campos: [
        { id: "1001", nombre: "Campo A1", firma: "Finca A", deposito_id: null, cliente_id: CLIENT_A },
        { id: "1002", nombre: "Campo A2", firma: "Finca A", deposito_id: null, cliente_id: CLIENT_A },
        { id: "2001", nombre: "Campo B1", firma: "Finca B", deposito_id: null, cliente_id: "22222222-2222-4222-8222-222222222222" },
      ],
      campanas: [], cultivos: [], labores: [], tipos_insumo: [], insumos: [], lotes: [],
    }, calls);
    const service = new SupabaseReadService(() => client);

    const result = await service.catalogos("2026-2027", requestWithIdentity(CLIENT_A));

    expect(result.campos.map((field) => field.id)).toEqual(["1001", "1002"]);
    expect(calls.find((call) => call.table === "campos")?.filters).toEqual([
      { kind: "eq", column: "cliente_id", value: CLIENT_A },
    ]);
  });

  it("oculta campos ajenos al consultar el historial por campoId", async () => {
    restoreEnv = setSupabaseEnv();
    const calls: QueryCall[] = [];
    const client = makeClient({
      perfiles: { id: USER_OPERATOR, rol: "operador" },
      cliente_operadores: { cliente_id: CLIENT_A, operador_id: USER_OPERATOR },
      usuario_campos: [{ user_id: USER_OPERATOR, campo_id: "1001" }],
      campos: [{ id: "1001", nombre: "Asignado", firma: "Finca A", deposito_id: null, cliente_id: CLIENT_A }],
    }, calls);
    const service = new SupabaseReadService(() => client);

    await expect(service.ordenes("2026-2027", "1002", undefined, 50, requestWithIdentity(USER_OPERATOR)))
      .rejects.toMatchObject({ status: 404 });
    expect(calls.some((call) => call.table === "ordenes")).toBe(false);
  });

  it("devuelve detalle e historial paginados con IDs grandes como cadenas", async () => {
    restoreEnv = setSupabaseEnv();
    const calls: QueryCall[] = [];
    const client = makeClient({
      perfiles: { id: USER_OPERATOR, rol: "consulta" },
      cliente_operadores: { cliente_id: CLIENT_A, operador_id: USER_OPERATOR },
      usuario_campos: [{ user_id: USER_OPERATOR, campo_id: "1001" }],
      campos: [{ id: "1001", nombre: "Campo", firma: "Finca A", deposito_id: null, cliente_id: CLIENT_A }],
      ordenes: [
        {
          id: "9007199254740993", numero_orden: 2, fecha: "2026-10-02", campana: "2026-2027", campo_id: "1001",
          cultivo_id: "3001", labor_id: "4001", superficie_ha: "10.25", superficie_producto_ha: null,
          estado_facturacion: "Facturada", observaciones: null, variedad: null,
          campos: { nombre: "Campo" }, cultivos: { nombre: "Soja" }, labores: { nombre: "Siembra" },
          orden_lotes: [{ lote_id: "2001", lotes: { nombre: "Lote 1" } }],
          insumos_ordenes: [{ insumo_id: "6001", dosis: "1.50", insumos: { nombre: "Herbicida", unidad_medida: "l/ha" } }],
        },
        {
          id: "9007199254740992", numero_orden: 1, fecha: "2026-10-01", campana: "2026-2027", campo_id: "1001",
          cultivo_id: "3001", labor_id: "4001", superficie_ha: "8.00", superficie_producto_ha: null,
          estado_facturacion: "Pendiente", observaciones: null, variedad: null,
          campos: { nombre: "Campo" }, cultivos: { nombre: "Soja" }, labores: { nombre: "Siembra" },
          orden_lotes: [], insumos_ordenes: [],
        },
      ],
    }, calls);
    const service = new SupabaseReadService(() => client);
    const request = requestWithIdentity(USER_OPERATOR);

    const first = await service.ordenes("2026-2027", undefined, undefined, 1, request);
    const next = await service.ordenes("2026-2027", undefined, first.nextCursor ?? undefined, 1, request);

    expect(first.items[0].id).toBe("9007199254740993");
    expect(first.items[0].insumos[0]).toMatchObject({ insumoId: "6001", dosis: "1.50" });
    expect(first.nextCursor).toBeTruthy();
    expect(next.items[0].id).toBe("9007199254740992");
    expect(calls.some((call) => call.table === "ordenes" && call.filters.some((filter) => filter.kind === "lt" && filter.value === "9007199254740993"))).toBe(true);
  });

  it("normaliza roles históricos y deja sin cliente al administrador global", async () => {
    restoreEnv = setSupabaseEnv();
    const adminId = "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb";
    const calls: QueryCall[] = [];
    const client = makeClient({
      perfiles: { id: adminId, rol: "central" },
      campos: [
        { id: "1001", nombre: "Campo A", firma: "Finca A", deposito_id: null, cliente_id: CLIENT_A },
        { id: "2001", nombre: "Campo B", firma: "Finca B", deposito_id: null, cliente_id: "22222222-2222-4222-8222-222222222222" },
      ],
      campanas: [], cultivos: [], labores: [], tipos_insumo: [], insumos: [], lotes: [],
    }, calls);
    const service = new SupabaseReadService(() => client);

    const me = await service.me(requestWithIdentity(adminId, null));

    expect(me.rol).toBe("admin");
    expect(me.clienteId).toBeNull();
    expect(me.email).toBeNull();
    const catalogos = await service.catalogos("2026-2027", requestWithIdentity(adminId, null));
    expect(catalogos.campos.map((field) => field.id)).toEqual(["1001", "2001"]);
    expect(calls.find((call) => call.table === "campos")?.filters).toEqual([]);
  });

  it("rechaza perfiles sin rol reconocido y falla cerrado", async () => {
    restoreEnv = setSupabaseEnv();
    const client = makeClient({ perfiles: { id: USER_OPERATOR, rol: "rol_inventado" } }, []);
    const service = new SupabaseReadService(() => client);

    await expect(service.me(requestWithIdentity(USER_OPERATOR))).rejects.toMatchObject({
      status: 403,
    });
  });
});
