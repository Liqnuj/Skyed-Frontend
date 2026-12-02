import { Building2, CalendarCheck2, CalendarDays, ClipboardList, History, LayoutGrid, PartyPopper, Users, Wrench } from "lucide-react";
import { useState } from "react";
import type { ReactNode } from "react";
import HistorialDescargas from "./HistorialDescargas";
import ExportMenu from "../../shared/ExportMenu";
import type { ExportFiltro } from "../../shared/ExportMenu";
import type { Avisar } from "../../shared/Avisos";
import "../../../styles/social/reportesPersonalizados.css";

type Opcion = { value: string; label: string };

type Props = {
  ambientes: { id_a: number; nombre_a: string }[];
  tipos: { id_tipo_eves: number; nombre_tipo_eves: string }[];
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

const SOLO_CON = (etiqueta: string): ExportFiltro => ({
  clave: "con_reservas", etiqueta, tipo: "select", opciones: [{ value: "1", label: "Sí" }],
});

const ESTADOS_RESERVA: Opcion[] = [
  { value: "nueva", label: "Recibida" },
  { value: "en_planificacion", label: "En planificación" },
  { value: "reprogramada", label: "Reprogramada" },
  { value: "confirmada", label: "Confirmada" },
  { value: "finalizada", label: "Finalizada" },
  { value: "cancelada", label: "Cancelada" },
];

/**
 * Reportes que cruzan varias tablas del panel. Cada uno responde una pregunta
 * del negocio; el servidor arma los datos y respeta los filtros elegidos.
 */
export default function ReportesPersonalizados({ ambientes, tipos, notify }: Props) {
  const [vista, setVista] = useState<"reportes" | "historial">("reportes");
  const [version, setVersion] = useState(0);
  const tarjetas: Tarjeta[] = [
    {
      clave: "reservas-completo",
      icono: <ClipboardList size={22} />,
      titulo: "Reservas completas",
      pregunta: "¿Qué reservó cada cliente, en qué ambiente, con qué servicios y en qué estado va?",
      cruza: ["Reservas", "Clientes", "Tipos de evento", "Ambientes", "Servicios"],
      filtros: [
        { clave: "estado", etiqueta: "Estado", tipo: "select", opciones: ESTADOS_RESERVA },
        { clave: "tipo_evento", etiqueta: "Tipo de evento", tipo: "select", opciones: tipos.map((t) => ({ value: String(t.id_tipo_eves), label: t.nombre_tipo_eves })) },
        { clave: "ambiente", etiqueta: "Ambiente", tipo: "select", opciones: ambientes.map((a) => ({ value: String(a.id_a), label: a.nombre_a })) },
        ...PERIODO,
      ],
    },
    {
      clave: "uso-ambientes",
      icono: <Building2 size={22} />,
      titulo: "Uso de ambientes",
      pregunta: "¿Qué ambientes se reservan más, cuánta gente reciben y cuánto dinero dejan?",
      cruza: ["Ambientes", "Reservas", "Servicios del ambiente"],
      filtros: [SOLO_CON("Solo ambientes con reservas"), ...PERIODO],
    },
    {
      clave: "demanda-servicios",
      icono: <Wrench size={22} />,
      titulo: "Demanda de servicios",
      pregunta: "¿Qué servicios piden más los clientes y cuáles están pendientes o no disponibles?",
      cruza: ["Servicios", "Reservas", "Ambientes"],
      filtros: [{ clave: "solo_pedidos", etiqueta: "Solo servicios pedidos", tipo: "select", opciones: [{ value: "1", label: "Sí" }] }, ...PERIODO],
    },
    {
      clave: "clientes-actividad",
      icono: <Users size={22} />,
      titulo: "Clientes y su actividad",
      pregunta: "¿Quiénes son los mejores clientes y cómo se relacionan con Skyed Social?",
      cruza: ["Usuarios", "Reservas", "PQRS", "Testimonios"],
      filtros: [SOLO_CON("Solo clientes con reservas"), ...PERIODO],
    },
    {
      clave: "tipos-evento",
      icono: <PartyPopper size={22} />,
      titulo: "Rendimiento por tipo de evento",
      pregunta: "¿Qué tipos de evento dejan más ingresos y cuáles se cancelan más?",
      cruza: ["Tipos de evento", "Reservas"],
      filtros: PERIODO,
    },
    {
      clave: "eventos-reservas",
      icono: <CalendarDays size={22} />,
      titulo: "Eventos con sus reservas",
      pregunta: "¿Cuántas reservas, invitados e ingresos tiene cada evento?",
      cruza: ["Eventos", "Tipos de evento", "Ambientes", "Reservas"],
      filtros: [
        { clave: "estado", etiqueta: "Estado del evento", tipo: "select", opciones: [{ value: "activo", label: "Activo" }, { value: "inactivo", label: "Inactivo" }] },
        SOLO_CON("Solo eventos con reservas"),
        { clave: "fecha_desde", etiqueta: "Fecha del evento, desde", tipo: "fecha" },
        { clave: "fecha_hasta", etiqueta: "Fecha del evento, hasta", tipo: "fecha" },
      ],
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
          version={version}
          reportes={[
            ...tarjetas.map((t) => ({ clave: t.clave, titulo: t.titulo })),
            { clave: "ambientes", titulo: "Ambientes" }, { clave: "servicios", titulo: "Servicios" },
            { clave: "eventos", titulo: "Eventos" }, { clave: "reservas", titulo: "Reservas" },
            { clave: "pqrs", titulo: "PQRS" }, { clave: "usuarios", titulo: "Usuarios" },
          ]}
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
                ruta={`social/${t.clave}`}
                archivo={`skyed-social-${t.clave}`}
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