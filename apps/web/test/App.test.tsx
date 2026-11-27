import { afterEach, describe, expect, it } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { App } from "../src/App";

afterEach(() => cleanup());

describe("App I1 sintética", () => {
  it("muestra carga y luego la primera pantalla del cliente A", async () => {
    render(<App />);
    expect(screen.getByRole("status").textContent).toMatch(/Cargando/);
    expect(await screen.findByText("Campo Demo Norte", {}, { timeout: 2000 })).toBeTruthy();
  });

  it("permite simular 401 sin conectar datos reales", async () => {
    const user = userEvent.setup();
    render(<App />);
    await screen.findByText("Campo Demo Norte", {}, { timeout: 2000 });

    const select = screen.getByLabelText("Simular estado HTTP");
    await user.selectOptions(select, "401");

    expect((await screen.findByRole("alert")).textContent).toMatch(/401 UNAUTHENTICATED/);
  });

  it("cambia de cliente ficticio sin mostrar datos del cliente B", async () => {
    const user = userEvent.setup();
    render(<App />);
    await screen.findByText("Campo Demo Norte", {}, { timeout: 2000 });

    await user.selectOptions(screen.getByLabelText("Cliente ficticio"), "b");

    expect(await screen.findByText("Campo Demo Oeste", {}, { timeout: 2000 })).toBeTruthy();
  });
});
