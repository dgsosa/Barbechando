import type {
  CatalogosResponse,
  MeResponse,
  OrdenDetalle,
  Paginated,
  Rol,
  Uuid,
} from "@barbechando/contracts";
import { decodeCursor, encodeCursor } from "../common/cursor";

export const MOCK_CLIENTE_A: Uuid = "11111111-1111-4111-8111-111111111111";
export const MOCK_CLIENTE_B: Uuid = "22222222-2222-4222-8222-222222222222";

export function mockIdentity(cliente: "a" | "b" = "a"): MeResponse {
  if (cliente === "b") {
    return {
      userId: "22222222-2222-4222-8222-222222222222",
      email: "cliente.b@example.test",
      rol: "cliente",
      clienteId: MOCK_CLIENTE_B,
    };
  }

  return {
    userId: "11111111-1111-4111-8111-111111111111",
    email: "cliente.a@example.test",
    rol: "cliente",
    clienteId: MOCK_CLIENTE_A,
  };
}

const catalogosA: CatalogosResponse = {
  campana: "2026-2027",
  campanas: ["2026-2027", "2025-2026"],
  campos: [{ id: "1001", nombre: "Campo Demo Norte", firma: "Firma Demo A", depositoId: "5001" }],
  lotes: [{ id: "2001", nombre: "Lote 1", campoId: "1001", superficieHa: "120.50" }],
  cultivos: [{ id: "3001", nombre: "Soja Demo" }],
  labores: [{ id: "4001", nombre: "Siembra demo", requiereInsumos: true }],
  tiposInsumo: [{ id: "7001", nombre: "Herbicida demo" }],
  insumos: [{ id: "6001", nombre: "Insumo demo 1", unidadMedida: "l/ha", tipoInsumoId: "7001" }],
};

const catalogosB: CatalogosResponse = {
  campana: "2026-2027",
  campanas: ["2026-2027", "2025-2026"],
  campos: [{ id: "1101", nombre: "Campo Demo Oeste", firma: "Firma Demo B", depositoId: "5101" }],
  lotes: [{ id: "2101", nombre: "Lote Oeste 1", campoId: "1101", superficieHa: "60.00" }],
  cultivos: [{ id: "3101", nombre: "Trigo demo" }],
  labores: [{ id: "4101", nombre: "Cosecha demo", requiereInsumos: false }],
  tiposInsumo: [{ id: "7101", nombre: "Fungicida demo" }],
  insumos: [{ id: "6101", nombre: "Insumo demo B", unidadMedida: "kg/ha", tipoInsumoId: "7101" }],
};

const ordenA: OrdenDetalle = {
  id: "8001",
  numeroOrden: 1,
  fecha: "2026-10-01",
  campana: "2026-2027",
  campoId: "1001",
  campoNombre: "Campo Demo Norte",
  cultivoId: "3001",
  cultivoNombre: "Soja Demo",
  laborId: "4001",
  laborNombre: "Siembra demo",
  superficieHa: "120.50",
  superficieProductoHa: null,
  estadoFacturacion: "Facturada",
  observaciones: "Orden sintética 1",
  variedad: null,
  lotes: [{ loteId: "2001", nombre: "Lote 1" }],
  insumos: [],
};

const ordenB: OrdenDetalle = {
  id: "8101",
  numeroOrden: 1,
  fecha: "2026-10-05",
  campana: "2026-2027",
  campoId: "1101",
  campoNombre: "Campo Demo Oeste",
  cultivoId: "3101",
  cultivoNombre: "Trigo demo",
  laborId: "4101",
  laborNombre: "Cosecha demo",
  superficieHa: "60.00",
  superficieProductoHa: null,
  estadoFacturacion: "Pendiente",
  observaciones: "Orden sintética B",
  variedad: null,
  lotes: [{ loteId: "2101", nombre: "Lote Oeste 1" }],
  insumos: [],
};

export function mockCatalogos(cliente: "a" | "b", campana: string): CatalogosResponse {
  const base = cliente === "b" ? catalogosB : catalogosA;
  return { ...base, campana };
}

export function decodeMockCursor(cursor: string): number | null {
  const id = decodeCursor(cursor);
  if (!id) return null;
  const parsed = Number(id);
  return Number.isSafeInteger(parsed) && parsed > 0 ? parsed : null;
}

export function encodeMockCursor(id: number): string {
  return encodeCursor(String(id));
}

export function mockOrdenes(
  cliente: "a" | "b",
  campana: string,
  campoId?: string,
  cursor?: string,
  limit = 50,
): Paginated<OrdenDetalle> {
  const source = cliente === "b" ? [ordenB] : [ordenA];
  let items = source.filter((orden) =>
    orden.campana === campana
    && (!campoId || orden.campoId === campoId),
  );

  if (cursor) {
    const cursorId = decodeMockCursor(cursor);
    if (cursorId !== null) {
      items = items.filter((orden) => Number(orden.id) < cursorId);
    }
  }

  const page = items.slice(0, limit);
  const last = page.at(-1);
  const nextCursor = items.length > page.length && last
    ? encodeMockCursor(Number(last.id))
    : null;

  return { items: page, nextCursor };
}

export function mockOrdenDetail(cliente: "a" | "b", id: string): OrdenDetalle | null {
  const source = cliente === "b" ? ordenB : ordenA;
  return source.id === id ? source : null;
}

export function mockRoles(): Rol[] {
  return ["admin", "cliente", "operador", "consulta"];
}
