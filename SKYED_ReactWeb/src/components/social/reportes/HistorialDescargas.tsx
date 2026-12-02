import { ChevronLeft, ChevronRight, FileSpreadsheet, FileText, History, Search } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { apiFetch } from "../../../services/api";

type Descarga = {
  id: number;
  fecha: string | null;
  usuario: string;
  correo: string | null;
  reporte: string;
  titulo: string;
  formato: "pdf" | "xlsx";
  filtros: Record<string, string> | never[];
  registros: number;
  tamano: number | null;
};

type Pagina = { data: Descarga[]; current_page: number; last_page: number; total: number };

type Props = {
  /** Cambia cada vez que se descarga un reporte, para recargar la lista. */
  version: number;
  reportes: { clave: string; titulo: string }[];
  /** Panel al que pertenece el historial (por defecto, Social). */
  modulo?: "social" | "deportivo";
};

const fechaLarga = (iso: string | null) =>
  iso ? new Date(iso).toLocaleString("es-CO", { dateStyle: "medium", timeStyle: "short", timeZone: "America/Bogota" }) : "—";

const peso = (bytes: number | null) => {
  if (bytes === null) return "—";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
};

export default function HistorialDescargas({ version, reportes, modulo = "social" }: Props) {
  const [pagina, setPagina] = useState(1);
  const [q, setQ] = useState("");
  const [qAplicada, setQAplicada] = useState("");
  const [reporte, setReporte] = useState("");
  const [formato, setFormato] = useState("");
  const [desde, setDesde] = useState("");
  const [hasta, setHasta] = useState("");
  const [datos, setDatos] = useState<Pagina | null>(null);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // La búsqueda por nombre espera un momento a que termines de escribir.
  useEffect(() => {
    const t = window.setTimeout(() => { setQAplicada(q.trim()); setPagina(1); }, 350);
    return () => window.clearTimeout(t);
  }, [q]);

  const cargar = useCallback(async () => {
    setCargando(true);
    setError(null);
    const p = new URLSearchParams({ page: String(pagina), per_page: "10" });
    if (qAplicada) p.set("q", qAplicada);
    if (reporte) p.set("reporte", reporte);
    if (formato) p.set("formato", formato);
    if (desde) p.set("desde", desde);
    if (hasta) p.set("hasta", hasta);
    try {
      setDatos((await apiFetch(`/reportes/${modulo}/historial?${p.toString()}`)) as Pagina);
    } catch (e) {
      setError(e instanceof Error ? e.message : "No se pudo cargar el historial.");
    } finally {
      setCargando(false);
    }
  }, [modulo, pagina, qAplicada, reporte, formato, desde, hasta]);

  useEffect(() => { void cargar(); }, [cargar, version]);

  const cambiar = (fn: () => void) => { fn(); setPagina(1); };
  const hayFiltros = Boolean(q || reporte || formato || desde || hasta);

  return (
    <div className="rp-historial">
      <div className="rp-filtros">
        <label className="rp-buscar">
          <Search size={15} aria-hidden="true" />
          <input type="search" placeholder="Buscar por nombre o correo" value={q} onChange={(e) => setQ(e.target.value)} />
        </label>
        <select value={reporte} onChange={(e) => cambiar(() => setReporte(e.target.value))} aria-label="Reporte">
          <option value="">Todos los reportes</option>
          {reportes.map((r) => <option key={r.clave} value={r.clave}>{r.titulo}</option>)}
        </select>
        <select value={formato} onChange={(e) => cambiar(() => setFormato(e.target.value))} aria-label="Formato">
          <option value="">PDF y Excel</option>
          <option value="pdf">PDF</option>
          <option value="xlsx">Excel</option>
        </select>
        <label className="rp-fecha"><span>Desde</span>
          <input type="date" value={desde} max={hasta || undefined} onChange={(e) => cambiar(() => setDesde(e.target.value))} />
        </label>
        <label className="rp-fecha"><span>Hasta</span>
          <input type="date" value={hasta} min={desde || undefined} onChange={(e) => cambiar(() => setHasta(e.target.value))} />
        </label>
        {hayFiltros && (
          <button type="button" className="rp-limpiar"
            onClick={() => { setQ(""); setQAplicada(""); setReporte(""); setFormato(""); setDesde(""); setHasta(""); setPagina(1); }}>
            Limpiar
          </button>
        )}
      </div>

      {error && <p className="rp-error" role="alert">{error}</p>}

      <div className="rp-lista" aria-busy={cargando}>
        {datos?.data.map((d) => {
          const filtros = Array.isArray(d.filtros) ? {} : d.filtros;
          const usados = Object.entries(filtros);
          return (
            <article className="rp-fila" key={d.id}>
              <div className={`rp-formato ${d.formato}`} aria-label={d.formato === "pdf" ? "PDF" : "Excel"}>
                {d.formato === "pdf" ? <FileText size={18} /> : <FileSpreadsheet size={18} />}
              </div>
              <div className="rp-fila-main">
                <strong>{d.titulo}</strong>
                <span className="rp-quien">{d.usuario}{d.correo ? ` · ${d.correo}` : ""}</span>
                <span className="rp-filtros-usados">
                  {usados.length === 0
                    ? "Sin filtros"
                    : usados.map(([k, v]) => `${k}: ${v}`).join(" · ")}
                </span>
              </div>
              <div className="rp-fila-meta">
                <span>{fechaLarga(d.fecha)}</span>
                <span>{d.registros.toLocaleString("es-CO")} {d.registros === 1 ? "registro" : "registros"}{d.tamano !== null ? ` · ${peso(d.tamano)}` : ""}</span>
              </div>
            </article>
          );
        })}

        {!cargando && !error && datos?.data.length === 0 && (
          <div className="rp-vacio">
            <History size={26} aria-hidden="true" />
            <p>{hayFiltros ? "Ninguna descarga coincide con esos filtros." : "Aún no se ha descargado ningún reporte."}</p>
          </div>
        )}
        {cargando && !datos && <p className="rp-cargando">Cargando historial…</p>}
      </div>

      {datos && datos.last_page > 1 && (
        <div className="rp-paginas">
          <button type="button" disabled={pagina <= 1} onClick={() => setPagina(pagina - 1)} aria-label="Página anterior"><ChevronLeft size={16} /></button>
          <span>Página {datos.current_page} de {datos.last_page} · {datos.total.toLocaleString("es-CO")} descargas</span>
          <button type="button" disabled={pagina >= datos.last_page} onClick={() => setPagina(pagina + 1)} aria-label="Página siguiente"><ChevronRight size={16} /></button>
        </div>
      )}
    </div>
  );
}
