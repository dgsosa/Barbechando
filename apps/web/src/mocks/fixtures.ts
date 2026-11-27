import type { CatalogosResponse, OrdenDetalle, Paginated } from "@barbechando/contracts";

export type MockState = "loading" | "empty" | "error" | "ready";

const catalogosA: CatalogosResponse = {
  campana: "2026-2027",
  campos: [
    { id: "1001", nombre: "Campo Demo Norte", firma: "Firma Demo A", depositoId: "5001" },
  ],
  lotes: [
    { id: "2001", nombre: "Lote 1", campoId: "1001", superficieHa: "120.50" },
  ],
  cultivos: [{ id: "3001", nombre: "Soja Demo" }],
  labores: [{ id: "4001", nombre: "Siembra demo", requiereInsumos: true }],
  tiposInsumo: [{ id: "7001", nombre: "Herbicida demo" }],
  insumos: [{ id: "6001", nombre: "Insumo demo 1", unidadMedida: "l/ha", tipoInsumoId: "7001" }],
};

const catalogosB: CatalogosResponse = {
  campana: "2026-2027",
  campos: [
    { id: "1101", nombre: "Campo Demo Oeste", firma: "Firma Demo B", depositoId: "5101" },
  ],
  lotes: [
    { id: "2101", nombre: "Lote Oeste 1", campoId: "1101", superficieHa: "60.00" },
  ],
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

export function loadClienteCatalogos(cliente: "a" | "b"): Promise<CatalogosResponse> {
  return new Promise((resolve) => {
    window.setTimeout(() => resolve(cliente === "a" ? catalogosA : catalogosB), 350);
  });
}

export function loadClienteOrdenes(
  cliente: "a" | "b",
  campana: string,
  campoId: string,
  cursor: string | null,
): Promise<Paginated<OrdenDetalle>> {
  return new Promise((resolve) => {
    window.setTimeout(() => {
      const source = cliente === "a" ? [ordenA] : [ordenB];
      let items = source.filter((orden) =>
        orden.campana === campana
        && (!campoId || orden.campoId === campoId),
      );

      if (cursor) {
        const cursorId = Number(cursor);
        items = items.filter((orden) => Number(orden.id) < cursorId);
      }

      resolve({ items, nextCursor: null });
    }, 350);
  });
}
