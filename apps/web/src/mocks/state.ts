import type { CatalogosResponse, OrdenDetalle, Paginated } from "@barbechando/contracts";
import type { MockState } from "./fixtures";
import { loadClienteCatalogos, loadClienteOrdenes } from "./fixtures";

interface DataState<T> {
  state: MockState;
  data: T | null;
}

export function createInitialCatalogosState(): DataState<CatalogosResponse> {
  return { state: "loading", data: null };
}

export function createInitialOrdenesState(): DataState<Paginated<OrdenDetalle>> {
  return { state: "loading", data: null };
}

export { loadClienteCatalogos, loadClienteOrdenes };
