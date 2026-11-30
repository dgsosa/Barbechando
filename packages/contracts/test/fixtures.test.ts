import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { ESTADOS_FACTURACION, ROLES } from "../src/index";

const here = dirname(fileURLToPath(import.meta.url));
const fixturesDir = resolve(here, "../fixtures");

const load = <T>(name: string): T =>
  JSON.parse(readFileSync(resolve(fixturesDir, name), "utf8")) as T;

interface Usuario {
  userId: string;
  email: string;
  rol: string;
  clienteId: string;
}

interface Cliente {
  clienteId: string;
  nombre: string;
  usuarios: Usuario[];
}

interface Catalogos {
  campana: string;
  campanas: string[];
  campos: { id: string; depositoId: string | null }[];
  lotes: { id: string; campoId: string }[];
  cultivos: { id: string }[];
  labores: { id: string }[];
  tiposInsumo: { id: string }[];
  insumos: { id: string; tipoInsumoId: string | null }[];
}

interface Orden {
  id: string;
  numeroOrden: number | null;
  campana: string;
  campoId: string | null;
  cultivoId: string | null;
  laborId: string | null;
  superficieHa: string | null;
  superficieProductoHa: string | null;
  estadoFacturacion: string;
  lotes: { loteId: string }[];
  insumos: { insumoId: string; dosis: string }[];
}

interface FixtureCliente {
  clienteId: string;
  catalogos: Catalogos;
  ordenes: Orden[];
}

const clientes = load<{ clientes: Cliente[] }>("clientes.json").clientes;
const fixtureA = load<FixtureCliente>("cliente-a.json");
const fixtureB = load<FixtureCliente>("cliente-b.json");
const fixtures = [fixtureA, fixtureB];

const ID = /^[1-9][0-9]*$/;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
const DECIMAL = /^-?[0-9]+(\.[0-9]+)?$/;
const CAMPANA = /^\d{4}-\d{4}$/;
const SECRETO = /eyJ|service_role|password|secret|postgres(ql)?:\/\//i;

const idsDe = (items: { id: string }[]) => items.map((i) => i.id);

describe("clientes sintéticos", () => {
  it("cada usuario pertenece al cliente que lo declara", () => {
    for (const cliente of clientes) {
      for (const usuario of cliente.usuarios) {
        expect(usuario.clienteId).toBe(cliente.clienteId);
      }
    }
  });

  it("usa roles válidos del esquema y correos del dominio reservado", () => {
    for (const cliente of clientes) {
      for (const usuario of cliente.usuarios) {
        expect(ROLES).toContain(usuario.rol);
        expect(usuario.email).toMatch(/@example\.test$/);
        expect(usuario.userId).toMatch(UUID);
      }
    }
  });

  it("los IDs de cliente de clientes.json coinciden con los fixtures", () => {
    expect(clientes.map((c) => c.clienteId)).toEqual([
      fixtureA.clienteId,
      fixtureB.clienteId,
    ]);
  });
});

describe.each([
  ["cliente A", fixtureA],
  ["cliente B", fixtureB],
])("%s", (_nombre, fixture) => {
  const { catalogos, ordenes } = fixture;

  it("tiene IDs numéricos como cadenas y decimales válidos", () => {
    expect(catalogos.campanas).toContain(catalogos.campana);
    for (const campana of catalogos.campanas) expect(campana).toMatch(CAMPANA);
    const todosIds = [
      ...idsDe(catalogos.campos),
      ...idsDe(catalogos.lotes),
      ...idsDe(catalogos.cultivos),
      ...idsDe(catalogos.labores),
      ...idsDe(catalogos.insumos),
      ...idsDe(catalogos.tiposInsumo),
      ...ordenes.map((o) => o.id),
    ];
    for (const id of todosIds) expect(id).toMatch(ID);
    for (const lote of catalogos.lotes) {
      expect(lote.id).toMatch(ID);
      expect(lote.campoId).toMatch(ID);
    }
    for (const orden of ordenes) {
      for (const d of [orden.superficieHa, orden.superficieProductoHa]) {
        if (d !== null) expect(d).toMatch(DECIMAL);
      }
      for (const insumo of orden.insumos) expect(insumo.dosis).toMatch(DECIMAL);
    }
  });

  it("no repite IDs dentro de un mismo catálogo", () => {
    for (const lista of [
      catalogos.campos,
      catalogos.lotes,
      catalogos.cultivos,
      catalogos.labores,
      catalogos.insumos,
      catalogos.tiposInsumo,
    ]) {
      const ids = idsDe(lista);
      expect(new Set(ids).size).toBe(ids.length);
    }
    const idsOrdenes = ordenes.map((o) => o.id);
    expect(new Set(idsOrdenes).size).toBe(idsOrdenes.length);
  });

  it("las órdenes solo referencian catálogos del mismo cliente", () => {
    const campos = new Set(idsDe(catalogos.campos));
    const lotes = new Set(idsDe(catalogos.lotes));
    const cultivos = new Set(idsDe(catalogos.cultivos));
    const labores = new Set(idsDe(catalogos.labores));
    const insumos = new Set(idsDe(catalogos.insumos));

    for (const orden of ordenes) {
      expect(orden.campana).toMatch(CAMPANA);
      if (orden.campoId !== null) expect(campos.has(orden.campoId)).toBe(true);
      if (orden.cultivoId !== null) expect(cultivos.has(orden.cultivoId)).toBe(true);
      if (orden.laborId !== null) expect(labores.has(orden.laborId)).toBe(true);
      for (const ref of orden.lotes) expect(lotes.has(ref.loteId)).toBe(true);
      for (const ins of orden.insumos) expect(insumos.has(ins.insumoId)).toBe(true);
    }
  });

  it("los lotes pertenecen a campos del mismo cliente", () => {
    const campos = new Set(idsDe(catalogos.campos));
    for (const lote of catalogos.lotes) expect(campos.has(lote.campoId)).toBe(true);
  });

  it("el número de orden es único por campo y campaña", () => {
    const claves = ordenes
      .filter((o) => o.numeroOrden !== null)
      .map((o) => `${o.campoId}|${o.campana}|${o.numeroOrden}`);
    expect(new Set(claves).size).toBe(claves.length);
  });

  it("los estados de facturación son válidos", () => {
    for (const orden of ordenes) {
      expect(ESTADOS_FACTURACION).toContain(orden.estadoFacturacion);
    }
  });

  it("no incluye secretos ni claves", () => {
    const texto = JSON.stringify(fixture);
    expect(texto).not.toMatch(SECRETO);
  });
});

describe("aislamiento entre clientes", () => {
  const compartidos = new Set(["6900"]);

  it("campos, lotes, cultivos, labores, tipos y órdenes no se repiten entre clientes", () => {
    const pares: [string, string[], string[]][] = [
      ["campos", idsDe(fixtureA.catalogos.campos), idsDe(fixtureB.catalogos.campos)],
      ["lotes", idsDe(fixtureA.catalogos.lotes), idsDe(fixtureB.catalogos.lotes)],
      ["cultivos", idsDe(fixtureA.catalogos.cultivos), idsDe(fixtureB.catalogos.cultivos)],
      ["labores", idsDe(fixtureA.catalogos.labores), idsDe(fixtureB.catalogos.labores)],
      ["tiposInsumo", idsDe(fixtureA.catalogos.tiposInsumo), idsDe(fixtureB.catalogos.tiposInsumo)],
      [
        "ordenes",
        fixtureA.ordenes.map((o) => o.id),
        fixtureB.ordenes.map((o) => o.id),
      ],
    ];
    for (const [, a, b] of pares) {
      const interseccion = a.filter((id) => b.includes(id));
      expect(interseccion).toEqual([]);
    }
  });

  it("solo los insumos públicos se comparten entre clientes", () => {
    const insumosA = idsDe(fixtureA.catalogos.insumos);
    const insumosB = idsDe(fixtureB.catalogos.insumos);
    const compartidosReal = insumosA.filter((id) => insumosB.includes(id));
    expect(compartidosReal.sort()).toEqual([...compartidos].sort());
  });

  it("ninguna orden de un cliente apunta a un campo del otro", () => {
    const camposA = new Set(idsDe(fixtureA.catalogos.campos));
    const camposB = new Set(idsDe(fixtureB.catalogos.campos));
    for (const orden of fixtureA.ordenes) {
      if (orden.campoId !== null) expect(camposB.has(orden.campoId)).toBe(false);
    }
    for (const orden of fixtureB.ordenes) {
      if (orden.campoId !== null) expect(camposA.has(orden.campoId)).toBe(false);
    }
  });

  it("existe un campo sin órdenes y una orden de otra campaña para probar filtros", () => {
    const camposConOrdenes = new Set(fixtureA.ordenes.map((o) => o.campoId));
    const sinOrdenes = idsDe(fixtureA.catalogos.campos).filter(
      (id) => !camposConOrdenes.has(id),
    );
    expect(sinOrdenes.length).toBeGreaterThan(0);
    expect(fixtureA.ordenes.some((o) => o.campana !== fixtureA.catalogos.campana)).toBe(true);
  });
});

describe("todos los fixtures", () => {
  it("tienen un clienteId distinto cada uno", () => {
    const ids = fixtures.map((f) => f.clienteId);
    expect(new Set(ids).size).toBe(ids.length);
  });
});
