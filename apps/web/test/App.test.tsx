import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";

const { getSessionMock, authStateChangeMock } = vi.hoisted(() => ({
  getSessionMock: vi.fn(),
  authStateChangeMock: vi.fn(),
}));

vi.mock("@supabase/supabase-js", () => ({
  createClient: () => ({
    auth: {
      getSession: getSessionMock,
      onAuthStateChange: authStateChangeMock,
      signInWithPassword: vi.fn(),
      signOut: vi.fn(),
    },
  }),
}));

const sessionFixture = {
  access_token: "unit-test-access-token",
  user: { id: "11111111-1111-4111-8111-111111111111", email: "consulta@example.test" },
};

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.unstubAllEnvs();
  vi.resetModules();
});

beforeEach(() => {
  vi.stubEnv("SUPABASE_URL", "https://example.supabase.co");
  vi.stubEnv("SUPABASE_ANON_KEY", "publishable-test-fixture");
  getSessionMock.mockResolvedValue({ data: { session: sessionFixture }, error: null });
  authStateChangeMock.mockReturnValue({ data: { subscription: { unsubscribe: vi.fn() } } });
});

async function renderApp() {
  vi.resetModules();
  const { App } = await import("../src/App");
  return render(<App />);
}

function mockApiFetch(campana = "2026-2027", empty = false) {
  vi.stubGlobal("fetch", vi.fn(async (input: RequestInfo | URL) => {
    const path = String(input);
    if (path === "/api/v1/me") {
      return new Response(JSON.stringify({
        userId: sessionFixture.user.id,
        email: sessionFixture.user.email,
        rol: "consulta",
        clienteId: sessionFixture.user.id,
      }), { status: 200, headers: { "Content-Type": "application/json" } });
    }
    if (path.startsWith("/api/v1/catalogos")) {
      return new Response(JSON.stringify({
        campana,
        campanas: ["2026-2027", "2025-2026"],
        campos: empty ? [] : [{ id: "1001", nombre: "Campo Demo Norte", firma: "Firma Demo A", depositoId: "5001" }],
        lotes: [{ id: "2001", nombre: "Lote 1", campoId: "1001", superficieHa: "120.50" }],
        cultivos: [{ id: "3001", nombre: "Soja Demo" }],
        labores: [{ id: "4001", nombre: "Siembra demo", requiereInsumos: true }],
        tiposInsumo: [{ id: "7001", nombre: "Herbicida demo" }],
        insumos: [{ id: "6001", nombre: "Insumo demo 1", unidadMedida: "l/ha", tipoInsumoId: "7001" }],
      }), { status: 200, headers: { "Content-Type": "application/json" } });
    }
    if (path.startsWith("/api/v1/ordenes")) {
      return new Response(JSON.stringify({
        items: empty ? [] : [{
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
  it("consulta Supabase mediante la API con la sesión real y no expone modo mock", async () => {
    mockApiFetch();
    await renderApp();

    expect(await screen.findByText("Campo Demo Norte", {}, { timeout: 2000 })).toBeTruthy();
    expect(await screen.findByText("JWT válido · consulta · consulta@example.test")).toBeTruthy();
    expect(screen.queryByText("Mock local")).toBeNull();
    expect(screen.queryByLabelText("Identidad mock")).toBeNull();
    expect(screen.queryByLabelText("Simular estado HTTP")).toBeNull();
    expect(screen.getByRole("option", { name: "2025-2026" })).toBeTruthy();

    const calls = vi.mocked(fetch).mock.calls;
    expect(calls.some(([input]) => String(input) === "/api/v1/me")).toBe(true);
    expect(calls.some(([input]) => String(input).startsWith("/api/v1/catalogos"))).toBe(true);
    expect(calls.some(([input]) => String(input).startsWith("/api/v1/ordenes"))).toBe(true);
    for (const [, init] of calls) {
      const headers = (init as RequestInit | undefined)?.headers as Record<string, string> | undefined;
      if (headers) expect(headers.Authorization).toBe(`Bearer ${sessionFixture.access_token}`);
    }
  });

  it("muestra el estado vacío entregado por la API", async () => {
    mockApiFetch("2026-2027", true);

    await renderApp();
    expect(await screen.findByText("No hay órdenes para los filtros seleccionados.", {}, { timeout: 2000 })).toBeTruthy();
  });

  it("muestra login real cuando aún no hay sesión, sin ofrecer mocks", async () => {
    getSessionMock.mockResolvedValue({ data: { session: null }, error: null });
    await renderApp();

    expect(await screen.findByLabelText("Email")).toBeTruthy();
    expect(screen.getByLabelText("Contraseña")).toBeTruthy();
    expect(screen.queryByText("Mock local")).toBeNull();
    expect(screen.queryByLabelText("Modo de autenticación")).toBeNull();
  });
});
