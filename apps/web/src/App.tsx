import { useEffect, useState } from "react";
import type { CatalogosResponse, OrdenDetalle, Paginated } from "@barbechando/contracts";
import { loadClienteCatalogos, loadClienteOrdenes } from "./mocks/fixtures";

const styles = {
  page: { maxWidth: 1120, margin: "0 auto", padding: 24, fontFamily: "system-ui, sans-serif" },
  card: { border: "1px solid #d8dee4", borderRadius: 10, padding: 16, background: "white" },
  controls: { display: "flex", gap: 12, flexWrap: "wrap" as const, alignItems: "end", marginBottom: 16 },
  label: { display: "grid", gap: 6, fontSize: 14 },
  select: { minWidth: 180, padding: 8, borderRadius: 6, border: "1px solid #b8c2cc" },
  grid: { display: "grid", gridTemplateColumns: "minmax(240px, 1fr) minmax(240px, 1fr)", gap: 16 },
  list: { display: "grid", gap: 8, padding: 0, margin: 0, listStyle: "none" },
  row: { display: "flex", justifyContent: "space-between", gap: 12, padding: 10, border: "1px solid #e5e7eb", borderRadius: 8 },
  muted: { color: "#667085" },
  error: { border: "1px solid #dc2626", borderRadius: 8, color: "#991b1b", background: "#fef2f2", padding: 12 },
};

export function App() {
  const [cliente, setCliente] = useState<"a" | "b">("a");
  const [campana, setCampana] = useState("2026-2027");
  const [campoId, setCampoId] = useState("");
  const [catalogos, setCatalogos] = useState<CatalogosResponse | null>(null);
  const [ordenes, setOrdenes] = useState<Paginated<OrdenDetalle> | null>(null);
  const [selected, setSelected] = useState<OrdenDetalle | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [simulation, setSimulation] = useState("none");

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);
    setSelected(null);

    if (simulation !== "none") {
      const messages: Record<string, string> = {
        "401": "401 UNAUTHENTICATED: no hay una sesión válida.",
        "403": "403 FORBIDDEN: el usuario no tiene acceso a este alcance.",
        "404": "404 NOT_FOUND: el recurso no existe o está fuera de alcance.",
        "503": "503 SERVICE_UNAVAILABLE: el servicio no está disponible.",
      };
      const timer = window.setTimeout(() => {
        if (cancelled) return;
        setLoading(false);
        setCatalogos(null);
        setOrdenes(null);
        setError(messages[simulation] ?? "Error simulado");
      }, 350);
      return () => {
        cancelled = true;
        window.clearTimeout(timer);
      };
    }

    Promise.all([
      loadClienteCatalogos(cliente),
      loadClienteOrdenes(cliente, campana, campoId, null),
    ]).then(([nextCatalogos, nextOrdenes]) => {
      if (cancelled) return;
      setCatalogos(nextCatalogos);
      setOrdenes(nextOrdenes);
      setLoading(false);
    }).catch(() => {
      if (cancelled) return;
      setError("No se pudo cargar el conjunto sintético.");
      setLoading(false);
    });

    return () => { cancelled = true; };
  }, [cliente, campana, campoId, simulation]);

  useEffect(() => { setCampoId(""); }, [cliente]);

  const campos = catalogos?.campos ?? [];

  return (
    <main style={styles.page}>
      <h1>Barbechando · Lectura I1</h1>
      <p style={styles.muted}>Modo de desarrollo con datos sintéticos. No usa Supabase ni datos reales.</p>

      <section style={{ ...styles.card, marginBottom: 16 }} aria-label="Filtros">
        <div style={styles.controls}>
          <label style={styles.label}>
            Cliente ficticio
            <select style={styles.select} value={cliente} onChange={(event) => setCliente(event.target.value as "a" | "b") }>
              <option value="a">Cliente Demo A</option>
              <option value="b">Cliente Demo B</option>
            </select>
          </label>

          <label style={styles.label}>
            Campaña
            <select style={styles.select} value={campana} onChange={(event) => setCampana(event.target.value)}>
              <option value="2026-2027">2026-2027</option>
              <option value="2025-2026">2025-2026</option>
            </select>
          </label>

          <label style={styles.label}>
            Campo
            <select style={styles.select} value={campoId} onChange={(event) => setCampoId(event.target.value)}>
              <option value="">Todos los campos</option>
              {campos.map((campo) => <option key={campo.id} value={campo.id}>{campo.nombre}</option>)}
            </select>
          </label>

          <label style={styles.label}>
            Simular estado HTTP
            <select style={styles.select} value={simulation} onChange={(event) => setSimulation(event.target.value)}>
              <option value="none">Sin error</option>
              <option value="401">401 no autenticado</option>
              <option value="403">403 sin permiso</option>
              <option value="404">404 no encontrado</option>
              <option value="503">503 servicio no disponible</option>
            </select>
          </label>
        </div>
      </section>

      {loading && <section style={styles.card} role="status">Cargando catálogos y órdenes sintéticas…</section>}
      {!loading && error && <section style={styles.error} role="alert">{error}</section>}
      {!loading && !error && ordenes?.items.length === 0 && <section style={styles.card} role="status">No hay órdenes para los filtros seleccionados.</section>}

      {!loading && !error && ordenes && ordenes.items.length > 0 && (
        <div style={styles.grid}>
          <section style={styles.card}>
            <h2>Historial</h2>
            <ul style={styles.list}>
              {ordenes.items.map((orden) => (
                <li key={orden.id}>
                  <button type="button" style={{ ...styles.row, width: "100%", textAlign: "left", background: "white", cursor: "pointer" }} onClick={() => setSelected(orden)}>
                    <span><strong>#{orden.numeroOrden ?? "-"}</strong> · {orden.campoNombre ?? "Sin campo"}</span>
                    <span style={styles.muted}>{orden.fecha ?? "Sin fecha"}</span>
                  </button>
                </li>
              ))}
            </ul>
            <p style={styles.muted}>Página sintética. {ordenes.nextCursor ? "Hay una página siguiente." : "Última página."}</p>
          </section>

          <section style={styles.card}>
            <h2>Detalle</h2>
            {selected ? (
              <dl>
                <dt><strong>Orden</strong></dt><dd>{selected.id}</dd>
                <dt><strong>Campaña</strong></dt><dd>{selected.campana}</dd>
                <dt><strong>Campo</strong></dt><dd>{selected.campoNombre ?? "Sin campo"}</dd>
                <dt><strong>Labor</strong></dt><dd>{selected.laborNombre ?? "Sin labor"}</dd>
                <dt><strong>Superficie</strong></dt><dd>{selected.superficieHa ?? "-"} ha</dd>
                <dt><strong>Estado</strong></dt><dd>{selected.estadoFacturacion}</dd>
                <dt><strong>Lotes</strong></dt><dd>{selected.lotes.map((lote) => lote.nombre).join(", ") || "Sin lotes"}</dd>
                <dt><strong>Insumos</strong></dt><dd>{selected.insumos.map((insumo) => insumo.nombre).join(", ") || "Sin insumos"}</dd>
              </dl>
            ) : <p style={styles.muted}>Seleccioná una orden para ver el detalle.</p>}
          </section>
        </div>
      )}

      {!loading && !error && catalogos && (
        <section style={{ ...styles.card, marginTop: 16 }}>
          <h2>Catálogos sintéticos</h2>
          <p>{catalogos.campos.length} campos · {catalogos.lotes.length} lotes · {catalogos.cultivos.length} cultivos · {catalogos.labores.length} labores · {catalogos.insumos.length} insumos</p>
        </section>
      )}
    </main>
  );
}
