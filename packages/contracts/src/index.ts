export const ERROR_CODES = [
  "UNAUTHENTICATED",
  "FORBIDDEN",
  "NOT_FOUND",
  "VALIDATION_ERROR",
  "CONFLICT",
  "SERVICE_UNAVAILABLE",
  "INTERNAL_ERROR",
] as const;

export type ErrorCode = (typeof ERROR_CODES)[number];

export interface ApiErrorDetail {
  field?: string;
  message: string;
}

export interface ApiErrorBody {
  error: {
    code: ErrorCode;
    message: string;
    details: ApiErrorDetail[];
  };
  requestId: string;
}

export interface Paginated<T> {
  items: T[];
  nextCursor: string | null;
}

export type Id = string;

export type Decimal = string;

export type Uuid = string;

export type BusinessDate = string;

export type UtcInstant = string;

export interface HealthResponse {
  status: "ok";
}

export const ROLES = [
  "admin",
  "cliente",
  "operador",
  "consulta",
] as const;

export type Rol = (typeof ROLES)[number];

export interface MeResponse {
  userId: Uuid;
  email: string | null;
  rol: Rol;
  clienteId: Uuid | null;
}

export interface Campo {
  id: Id;
  nombre: string;
  firma: string;
  depositoId: Id | null;
}

export interface Lote {
  id: Id;
  nombre: string;
  campoId: Id;
  superficieHa: Decimal | null;
}

export interface Cultivo {
  id: Id;
  nombre: string;
}

export interface Labor {
  id: Id;
  nombre: string;
  requiereInsumos: boolean;
}

export interface TipoInsumo {
  id: Id;
  nombre: string;
}

export interface Insumo {
  id: Id;
  nombre: string;
  unidadMedida: string | null;
  tipoInsumoId: Id | null;
}

export interface CatalogosResponse {
  campana: string;
  campanas: string[];
  campos: Campo[];
  lotes: Lote[];
  cultivos: Cultivo[];
  labores: Labor[];
  tiposInsumo: TipoInsumo[];
  insumos: Insumo[];
}

export const ESTADOS_FACTURACION = ["Pendiente", "Facturada", "Propia"] as const;

export type EstadoFacturacion = (typeof ESTADOS_FACTURACION)[number];

export interface OrdenResumen {
  id: Id;
  numeroOrden: number | null;
  fecha: BusinessDate | null;
  campana: string;
  campoId: Id | null;
  campoNombre: string | null;
  cultivoId: Id | null;
  cultivoNombre: string | null;
  laborId: Id | null;
  laborNombre: string | null;
  superficieHa: Decimal | null;
  superficieProductoHa: Decimal | null;
  estadoFacturacion: EstadoFacturacion;
}

export interface OrdenLoteRef {
  loteId: Id;
  nombre: string;
}

export interface OrdenInsumo {
  insumoId: Id;
  nombre: string;
  unidadMedida: string | null;
  dosis: Decimal;
}

export interface OrdenDetalle extends OrdenResumen {
  observaciones: string | null;
  variedad: string | null;
  lotes: OrdenLoteRef[];
  insumos: OrdenInsumo[];
}
