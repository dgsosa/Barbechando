import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { App } from "../src/App";

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

function mockApiFetch(campana = "2026-2027") {
  vi.stubGlobal("fetch", vi.fn(async (input: RequestInfo | URL) => {
    const path = String(input);
    if (path.startsWith("/api/v1/catalogos")) {
      return new Response(JSON.stringify({
        campana,
        campanas: ["2026-2027", "2025-2026"],
        campos: [{ id: "1001", nombre: "Campo Demo Norte", firma: "Firma Demo A", depositoId: "5001" }],
        lotes: [{ id: "2001", nombre: "Lote 1", campoId: "1001", superficieHa: "120.50" }],
        cultivos: [{ id: "3001", nombre: "Soja Demo" }],
        labores: [{ id: "4001", nombre: "Siembra demo", requiereInsumos: true }],
        tiposInsumo: [{ id: "7001", nombre: "Herbicida demo" }],
        insumos: [{ id: "6001", nombre: "Insumo demo 1", unidadMedida: "l/ha", tipoInsumoId: "7001" }],
      }), { status: 200, headers: { "Content-Type": "application/json" } });
    }
    if (path.startsWith("/api/v1/ordenes")) {
      return new Response(JSON.stringify({
        items: [{
          id: "8001",
          numeroOrden: 1,
          fecha: "2026-10-01",
          campana,
          campoId: "1001",
          campoNombre: "Campo Demo Norte",
          cultivoId: "3001",
          cultivoNombre: "Soja Demo",
          laborId: "4001",
          laborNombre: "Siembra demo",
          superficieHa: "120.50",
          superficieProductoHa: null,
          estadoFacturacion: "Facturada",
        }],
        nextCursor: null,
      }), { status: 200, headers: { "Content-Type": "application/json" } });
    }
    return new Response("", { status: 404 });
  }));
}

describe("App I1 vía HTTP", () => {
  it("consume catálogos e historial desde la API", async () => {
    mockApiFetch();
    render(<App />);

    expect(await screen.findByText("Campo Demo Norte", {}, { timeout: 2000 })).toBeTruthy();

    const calls = vi.mocked(fetch).mock.calls;
    expect(calls.some(([input]) => String(input).startsWith("/api/v1/catalogos"))).toBe(true);
    expect(calls.some(([input]) => String(input).startsWith("/api/v1/ordenes"))).toBe(true);
  });

  it("envía la identidad mock y el header de error a la API", async () => {
    mockApiFetch();
    const user = userEvent.setup();
    render(<App />);

    await screen.findByText("Campo Demo Norte", {}, { timeout: 2000 });
    await user.selectOptions(screen.getByLabelText("Identidad mock"), "mock:b");
    await user.selectOptions(screen.getByLabelText("Simular estado HTTP"), "401");

    await vi.waitFor(() => {
      const lastCatalogRequest = vi.mocked(fetch).mock.calls
        .findLast(([input]) => String(input).startsWith("/api/v1/catalogos"));
      expect(lastCatalogRequest).toBeTruthy();
      const init = lastCatalogRequest?.[1] as RequestInit;
      const headers = init.headers as Record<string, string>;
      expect(headers.Authorization).toBe("Bearer mock:b");
      expect(headers["x-mock-error"]).toBe("401");
    });
  });

  it("muestra el estado vacío entregado por la API", async () => {
    vi.stubGlobal("fetch", vi.fn(async (input: RequestInfo | URL) => {
      const path = String(input);
      if (path.startsWith("/api/v1/catalogos")) {
        return new Response(JSON.stringify({ campana: "2026-2027", campanas: ["2026-2027"], campos: [], lotes: [], cultivos: [], labores: [], tiposInsumo: [], insumos: [] }), { status: 200, headers: { "Content-Type": "application/json" } });
      }
      return new Response(JSON.stringify({ items: [], nextCursor: null }), { status: 200, headers: { "Content-Type": "application/json" } });
    }));

    render(<App />);
    expect(await screen.findByText("No hay órdenes para los filtros seleccionados.", {}, { timeout: 2000 })).toBeTruthy();
  });
});
