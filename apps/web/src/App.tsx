import { useEffect, useState } from "react";
import type { ApiErrorBody, CatalogosResponse, OrdenDetalle, Paginated } from "@barbechando/contracts";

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

async function readApi<T>(path: string, init: RequestInit): Promise<T> {
  const response = await fetch(path, init);
  if (!response.ok) {
    let body: ApiErrorBody | null;
    try {
      body = await response.json() as ApiErrorBody;
    } catch {
      body = null;
    }
    const code = body?.error.code ?? `HTTP_${response.status}`;
    throw new Error(`${response.status} ${code}: ${body?.error.message ?? response.statusText}`);
  }
  return response.json() as Promise<T>;
}

export function App() {
  const [identityMock, setIdentityMock] = useState("mock:a");
  const [campana, setCampana] = useState("2026-2027");
  const [campoId, setCampoId] = useState("");
  const [catalogos, setCatalogos] = useState<CatalogosResponse | null>(null);
  const [ordenes, setOrdenes] = useState<Paginated<OrdenDetalle> | null>(null);
  const [selected, setSelected] = useState<OrdenDetalle | null>(null);
  const [cursor, setCursor] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [simulation, setSimulation] = useState("none");

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError(null);
    setSelected(null);

    const headers: HeadersInit = {
      Authorization: `Bearer ${identityMock}`,
      ...(simulation === "none" ? {} : { "x-mock-error": simulation }),
    };

    Promise.all([
      readApi<CatalogosResponse>(`/api/v1/catalogos?campana=${encodeURIComponent(campana)}`, { headers, signal: controller.signal }),
      readApi<Paginated<OrdenDetalle>>(`/api/v1/ordenes?campana=${encodeURIComponent(campana)}&campoId=${encodeURIComponent(campoId)}&limit=50${cursor ? `&cursor=${encodeURIComponent(cursor)}` : ""}`, { headers, signal: controller.signal }),
    ]).then(([nextCatalogos, nextOrdenes]) => {
      setCatalogos(nextCatalogos);
      setOrdenes(nextOrdenes);
      setLoading(false);
    }).catch((reason: unknown) => {
      if (controller.signal.aborted) return;
      setCatalogos(null);
      setOrdenes(null);
      setLoading(false);
      setError(reason instanceof Error ? reason.message : "No se pudo cargar la API sintética.");
    });

    return () => controller.abort();
  }, [identityMock, campana, campoId, cursor, simulation]);

  useEffect(() => {
    setCampoId("");
    setCursor(null);
  }, [identityMock]);

  useEffect(() => {
    setCursor(null);
  }, [campana, campoId, simulation]);

  const campos = catalogos?.campos ?? [];

  async function selectOrden(id: string): Promise<void> {
    const headers: HeadersInit = {
      Authorization: `Bearer ${identityMock}`,
      ...(simulation === "none" ? {} : { "x-mock-error": simulation }),
    };
    try {
      const detail = await readApi<OrdenDetalle>(`/api/v1/ordenes/${encodeURIComponent(id)}`, { headers });
      setSelected(detail);
    } catch (reason: unknown) {
      setError(reason instanceof Error ? reason.message : "No se pudo cargar el detalle.");
    }
  }

  return (
    <main style={styles.page}>
      <h1>Barbechando · Lectura I1</h1>
      <p style={styles.muted}>La interfaz consume la API local; los datos y errores mock viven en el backend.</p>

      <section style={{ ...styles.card, marginBottom: 16 }} aria-label="Filtros">
        <div style={styles.controls}>
          <label style={styles.label}>Identidad mock
            <select style={styles.select} value={identityMock} onChange={(event) => setIdentityMock(event.target.value)}>
              <option value="mock:a">Cliente Demo A</option>
              <option value="mock:b">Cliente Demo B</option>
            </select>
          </label>

          <label style={styles.label}>Campaña
            <select style={styles.select} value={campana} onChange={(event) => setCampana(event.target.value)}>
              <option value="2026-2027">2026-2027</option>
              <option value="2025-2026">2025-2026</option>
            </select>
          </label>

          <label style={styles.label}>Campo
            <select style={styles.select} value={campoId} onChange={(event) => setCampoId(event.target.value)}>
              <option value="">Todos los campos</option>
              {campos.map((campo) => <option key={campo.id} value={campo.id}>{campo.nombre}</option>)}
            </select>
          </label>

          <label style={styles.label}>Simular estado HTTP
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

      {loading && <section style={styles.card} role="status">Cargando desde la API…</section>}
      {!loading && error && <section style={styles.error} role="alert">{error}</section>}
      {!loading && !error && ordenes?.items.length === 0 && <section style={styles.card} role="status">No hay órdenes para los filtros seleccionados.</section>}

      {!loading && !error && ordenes && ordenes.items.length > 0 && (
        <div style={styles.grid}>
          <section style={styles.card}>
            <h2>Historial</h2>
            <ul style={styles.list}>
              {ordenes.items.map((orden) => (
                <li key={orden.id}>
                  <button type="button" style={{ ...styles.row, width: "100%", textAlign: "left", background: "white", cursor: "pointer" }} onClick={() => void selectOrden(orden.id)}>
                    <span><strong>#{orden.numeroOrden ?? "-"}</strong> · {orden.campoNombre ?? "Sin campo"}</span>
                    <span style={styles.muted}>{orden.fecha ?? "Sin fecha"}</span>
                  </button>
                </li>
              ))}
            </ul>
            <p style={styles.muted}>Página entregada por API. {ordenes.nextCursor ? "Hay una página siguiente." : "Última página."}</p>
            {cursor && (
              <button type="button" onClick={() => setCursor(null)}>Volver a la primera página</button>
            )}
            {ordenes.nextCursor && (
              <button type="button" onClick={() => setCursor(ordenes.nextCursor)}>Siguiente página</button>
            )}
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
