import { CalendarCheck2, CalendarDays, ClipboardList, Handshake, History, LayoutGrid, Package, Trophy, Users } from "lucide-react";
import { useState } from "react";
import type { ReactNode } from "react";
import ExportMenu from "../shared/ExportMenu";
import type { ExportFiltro } from "../shared/ExportMenu";
import HistorialDescargas from "../social/reportes/HistorialDescargas";
import type { Avisar } from "../shared/Avisos";
import "../../styles/deportivo/reportesPersonalizados.css";

type Opcion = { value: string; label: string };

type Props = {
  eventos: { id: number; nombre: string }[];
  notify: Avisar;
};

type Tarjeta = {
  clave: string;
  icono: ReactNode;
  titulo: string;
  pregunta: string;
  cruza: string[];
  filtros: ExportFiltro[];
};

const PERIODO: ExportFiltro[] = [
  { clave: "fecha_desde", etiqueta: "Fecha del evento, desde", tipo: "fecha" },
  { clave: "fecha_hasta", etiqueta: "Fecha del evento, hasta", tipo: "fecha" },
];

const SI = (clave: string, etiqueta: string): ExportFiltro => ({
  clave, etiqueta, tipo: "select", opciones: [{ value: "1", label: "Sí" }],
});

const ESTADOS_INSCRIPCION: Opcion[] = [
  { value: "pendiente", label: "Pendiente" },
  { value: "confirmada", label: "Confirmada" },
  { value: "cancelada", label: "Cancelada" },
];
const ESTADOS_PAGO: Opcion[] = [
  { value: "pendiente", label: "Pendiente" },
  { value: "confirmado", label: "Confirmado" },
  { value: "rechazado", label: "Rechazado" },
  { value: "cancelado", label: "Cancelado" },
];
const ESTADOS_KIT: Opcion[] = [
  { value: "entregado", label: "Entregado" },
  { value: "pendiente", label: "Pendiente de entrega" },
  { value: "sin_kit", label: "No pidió kit" },
];
const ESTADOS_EVENTO: Opcion[] = [
  { value: "activo", label: "Activo" },
  { value: "inactivo", label: "Inactivo" },
  { value: "inhabilitado", label: "Inhabilitado" },
  { value: "finalizado", label: "Finalizado" },
];
const TIPOS_EVENTO: Opcion[] = [
  { value: "ruta", label: "Ruta" },
  { value: "mtb", label: "MTB" },
  { value: "gravel", label: "Gravel" },
  { value: "pista", label: "Pista" },
  { value: "bmx", label: "BMX" },
];
const TALLAS: Opcion[] = ["XS", "S", "M", "L", "XL", "XXL"].map((t) => ({ value: t, label: t }));
const ESTADOS_RESULTADO: Opcion[] = [
  { value: "oficial", label: "Oficial" },
  { value: "en revision", label: "En revisión" },
  { value: "descalificado", label: "Descalificado" },
];

/** Todos los reportes del Deportivo, para el filtro del historial. */
const TODOS_LOS_REPORTES = [
  { clave: "eventos", titulo: "Eventos" },
  { clave: "inscripciones-pagos", titulo: "Inscripciones y pagos" },
  { clave: "resultados", titulo: "Resultados" },
  { clave: "kits", titulo: "Kits" },
  { clave: "entregas-kits", titulo: "Entregas de kits" },
  { clave: "patrocinadores", titulo: "Patrocinadores" },
  { clave: "rutas", titulo: "Rutas" },
  { clave: "estaciones", titulo: "Estaciones" },
  { clave: "usuarios", titulo: "Usuarios" },
];

/**
 * Reportes que cruzan varias tablas del Deportivo. Cada uno responde una pregunta
 * del negocio; el servidor arma los datos y respeta los filtros elegidos.
 */
export default function ReportesPersonalizadosDeportivo({ eventos, notify }: Props) {
  const [vista, setVista] = useState<"reportes" | "historial">("reportes");
  const [version, setVersion] = useState(0);

  const opcionesEvento: Opcion[] = eventos.map((e) => ({ value: String(e.id), label: e.nombre }));
  const filtroEvento: ExportFiltro = { clave: "evento", etiqueta: "Evento", tipo: "select", opciones: opcionesEvento };

  const tarjetas: Tarjeta[] = [
    {
      clave: "inscripciones-completo",
      icono: <ClipboardList size={22} />,
      titulo: "Inscripciones completas",
      pregunta: "¿Quién se inscribió, a qué evento y categoría, cómo va su pago, su kit y su resultado?",
      cruza: ["Inscripciones", "Participantes", "Eventos", "Categorías", "Pagos", "Kits", "QR", "Resultados"],
      filtros: [
        { clave: "estado", etiqueta: "Estado de la inscripción", tipo: "select", opciones: ESTADOS_INSCRIPCION },
        { clave: "pago", etiqueta: "Estado del pago", tipo: "select", opciones: ESTADOS_PAGO },
        filtroEvento,
        { clave: "kit", etiqueta: "Kit", tipo: "select", opciones: ESTADOS_KIT },
        SI("invitado", "Solo con invitado"),
        ...PERIODO,
      ],
    },
    {
      clave: "resumen-eventos",
      icono: <CalendarDays size={22} />,
      titulo: "Resumen por evento",
      pregunta: "¿Cómo le fue a cada evento en inscritos, cupos, dinero recaudado, kits y resultados?",
      cruza: ["Eventos", "Inscripciones", "Pagos", "Kits", "Resultados", "Rutas", "Patrocinadores"],
      filtros: [
        { clave: "estado", etiqueta: "Estado del evento", tipo: "select", opciones: ESTADOS_EVENTO },
        { clave: "tipo", etiqueta: "Tipo de evento", tipo: "select", opciones: TIPOS_EVENTO },
        SI("con_inscritos", "Solo eventos con inscritos"),
        ...PERIODO,
      ],
    },
    {
      clave: "demanda-kits",
      icono: <Package size={22} />,
      titulo: "Kits por evento y talla",
      pregunta: "¿Cuántos kits pidieron por talla, cuántos se entregaron y qué tallas se quedan cortas?",
      cruza: ["Eventos", "Kits y tallas", "Inscripciones", "Invitados", "Entregas"],
      filtros: [
        filtroEvento,
        { clave: "talla", etiqueta: "Talla", tipo: "select", opciones: TALLAS },
        SI("solo_faltantes", "Solo tallas con faltante"),
        ...PERIODO,
      ],
    },
    {
      clave: "participantes-trayectoria",
      icono: <Users size={22} />,
      titulo: "Participantes y su trayectoria",
      pregunta: "¿Quiénes son los participantes más activos, cuánto han pagado y qué resultados y premios tienen?",
      cruza: ["Participantes", "Inscripciones", "Pagos", "Resultados", "Premios", "Kits"],
      filtros: [SI("con_resultados", "Solo con resultados"), SI("con_premios", "Solo con premios"), ...PERIODO],
    },
    {
      clave: "podio-premios",
      icono: <Trophy size={22} />,
      titulo: "Podio y premios",
      pregunta: "¿Quién ganó en cada evento y categoría, con qué tiempo y qué premio recibió?",
      cruza: ["Resultados", "Participantes", "Eventos", "Categorías", "Premios"],
      filtros: [
        filtroEvento,
        { clave: "estado", etiqueta: "Estado del resultado", tipo: "select", opciones: ESTADOS_RESULTADO },
        SI("solo_podio", "Solo podio (top 3)"),
        SI("solo_premiados", "Solo con premio"),
        ...PERIODO,
      ],
    },
    {
      clave: "patrocinadores-eventos",
      icono: <Handshake size={22} />,
      titulo: "Patrocinadores y su alcance",
      pregunta: "¿Qué eventos apoya cada patrocinador y cuánta gente se inscribió en ellos?",
      cruza: ["Patrocinadores", "Eventos", "Inscripciones"],
      filtros: [filtroEvento, SI("con_eventos", "Solo con eventos"), ...PERIODO],
    },
  ];

  return (
    <section className="section-view" aria-label="Reportes personalizados">
      <div className="section-header">
        <div>
          <span className="card-kicker">ANÁLISIS</span>
          <h2>Reportes personalizados</h2>
          <p className="rp-intro">
            <CalendarCheck2 size={15} aria-hidden="true" /> Cada reporte junta información de varias tablas.
            Elige los filtros dentro de “Exportar” y descarga el PDF o el Excel con todos los registros.
          </p>
        </div>
      </div>

      <div className="rp-tabs" role="tablist" aria-label="Vista de reportes">
        <button type="button" role="tab" aria-selected={vista === "reportes"} className={vista === "reportes" ? "activa" : ""} onClick={() => setVista("reportes")}>
          <LayoutGrid size={15} aria-hidden="true" /> Reportes
        </button>
        <button type="button" role="tab" aria-selected={vista === "historial"} className={vista === "historial" ? "activa" : ""} onClick={() => setVista("historial")}>
          <History size={15} aria-hidden="true" /> Historial de descargas
        </button>
      </div>

      {vista === "historial" ? (
        <HistorialDescargas
          modulo="deportivo"
          version={version}
          reportes={[...tarjetas.map((t) => ({ clave: t.clave, titulo: t.titulo })), ...TODOS_LOS_REPORTES]}
        />
      ) : (
        <div className="rp-grid">
          {tarjetas.map((t) => (
            <article className="admin-card rp-card" key={t.clave}>
              <div className="rp-icono" aria-hidden="true">{t.icono}</div>
              <h3>{t.titulo}</h3>
              <p className="rp-pregunta">{t.pregunta}</p>
              <ul className="rp-cruza" aria-label="Información que junta">
                {t.cruza.map((c) => <li key={c}>{c}</li>)}
              </ul>
              <div className="rp-accion">
                <ExportMenu
                  ruta={`deportivo/${t.clave}`}
                  archivo={`skyed-deportivo-${t.clave}`}
                  filtros={t.filtros}
                  onMensaje={notify}
                  onDescargado={() => setVersion((v) => v + 1)}
                />
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
