import RutaMapaModal from "./RutaMapaModal";
import { useEffect, useMemo, useRef, useState, type FormEvent, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { ArrowRight, ImagePlus, Loader2, Map as MapIcon, MapPin, Pencil, Plus, Trash2, Upload, X } from "lucide-react";
import { apiFetch } from "../../services/api";
import ExportMenu from "../shared/ExportMenu";
import type { Avisar } from "../shared/Avisos";
import type { OpcionesConfirmacion } from "../shared/ConfirmDialog";
import { prepararImagen } from "../../utils/prepararImagen";
import { limpiarCampoValidacion, validarFormularioDeportivo } from "../../utils/validarFormularioDeportivo";
import { DRAFT_PREFIX, capitalizeFirst, clearDraft, usePersistentState } from "../../utils/borradorFormulario";
import "../../styles/deportivo/PatrocinadorOpciones.css";
import { coincideBusqueda } from "../../utils/busqueda";
import { soloLetras } from "../../utils/validaciones";

const MAX_GPX_MB = 5;

export type CatalogoDeportivo = "patrocinadores" | "rutas" | "estaciones";

export type EventoOpcion = { id: number; nombre: string; distancia?: string | null };

export type Patrocinador = {
  id_p: number;
  nombre_p: string;
  logo_p?: string | null;
  telefono_p?: string | null;
  correo_p?: string | null;
  pagina_web_p?: string | null;
  aporte_p?: string | null;
  estado_p?: string | null;
  eventos?: Array<{
    id_e: number;
    nombre_e: string;
    pivot?: { detalle?: string | null; nivel?: string | null; tipos_aporte?: string | null };
  }>;
};

export type RutaEvento = {
  id_re: number;
  id_e: number | null;
  nombre_re: string;
  estado_re?: string | null;
  distancia_re?: string | null;
  desnivel_re?: string | null;
  descripcion_re?: string | null;
  archivo_gpx_re?: string | null;
  evento?: { id_e: number; nombre_e: string };
};

export type Estacion = {
  id_est: number;
  id_e: number;
  nombre_est?: string | null;
  tipo_est: string;
  kilometro_est?: string | null;
  latitud_est?: number | string | null;
  longitud_est?: number | string | null;
  descripcion_pest?: string | null;
  estado_est?: string | null;
  evento?: { id_e: number; nombre_e: string };
};

type Paginated<T> = {
  data: T[];
  last_page?: number;
  meta?: { last_page?: number };
};

type ModalState =
  | { tipo: "patrocinador"; item?: Patrocinador }
  | { tipo: "ruta"; item?: RutaEvento }
  | { tipo: "estacion"; item?: Estacion }
  | null;

type RegistroEliminable =
  | { tipo: "patrocinador"; item: Patrocinador }
  | { tipo: "ruta"; item: RutaEvento }
  | { tipo: "estacion"; item: Estacion };

export const TIPOS_ESTACION = [
  ["hidratacion", "Hidratación"],
  ["ambulancia", "Ambulancia"],
  ["primeros_auxilios", "Primeros auxilios"],
  ["control", "Control"],
  ["meta", "Meta"],
  ["general", "General"],
] as const;

const normalizar = (value: string) =>
  value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

export async function listarTodo<T>(ruta: string): Promise<T[]> {
  const primera: Paginated<T> = await apiFetch(`${ruta}?per_page=500&page=1`);
  if (!Array.isArray(primera.data)) {
    throw new Error("La respuesta de la API no tiene el formato esperado.");
  }

  const paginas = [primera.data];
  const ultimaPagina = Math.max(1, Number(primera.meta?.last_page ?? primera.last_page ?? 1));
  for (let pagina = 2; pagina <= ultimaPagina; pagina += 1) {
    const respuesta: Paginated<T> = await apiFetch(`${ruta}?per_page=500&page=${pagina}`);
    if (!Array.isArray(respuesta.data)) {
      throw new Error("La respuesta de la API no tiene el formato esperado.");
    }
    paginas.push(respuesta.data);
  }
  return paginas.flat();
}

/** Filas por página en las tablas del panel. */
const POR_PAGINA = 10;

/** Botones de paginación: Anterior, números de página y Siguiente. No se muestra si todo cabe en una página. */
function Paginador({ actual, ultima, total, onCambiar }: {
  actual: number;
  ultima: number;
  total: number;
  onCambiar: (pagina: number) => void;
}) {
  if (ultima <= 1) return null;
  const desde = (actual - 1) * POR_PAGINA + 1;
  const hasta = Math.min(actual * POR_PAGINA, total);

  // Ventana de números alrededor de la página actual, con la primera y la última siempre visibles.
  const numeros: Array<number | "…"> = [];
  for (let n = 1; n <= ultima; n++) {
    if (n === 1 || n === ultima || Math.abs(n - actual) <= 1) numeros.push(n);
    else if (numeros[numeros.length - 1] !== "…") numeros.push("…");
  }

  return (
    <div role="navigation" aria-label="Paginación" className="adp-barra">
      <button type="button" className="secondary-btn" disabled={actual <= 1} style={actual <= 1 ? { visibility: "hidden" } : undefined} onClick={() => onCambiar(actual - 1)}>Anterior</button>
      {numeros.map((n, i) => n === "…"
        ? <span key={`p${i}`} className="adp-puntos" aria-hidden="true">…</span>
        : (
          <button
            key={n}
            type="button"
            className={n === actual ? "primary-btn" : "secondary-btn"}
            aria-current={n === actual ? "page" : undefined}
            aria-label={`Ir a la página ${n}`}
            onClick={() => onCambiar(n)}
          >{n}</button>
        ))}
      <button type="button" className="secondary-btn" disabled={actual >= ultima} style={actual >= ultima ? { visibility: "hidden" } : undefined} onClick={() => onCambiar(actual + 1)}>Siguiente</button>
      <span className="adp-resumen">Mostrando {desde}–{hasta} de {total}</span>
    </div>
  );
}

function TableSection({
  title,
  action,
  onAction,
  toolbar,
  exportar,
  pie,
  children,
}: {
  title: string;
  action?: string;
  onAction?: () => void;
  toolbar?: ReactNode;
  exportar?: ReactNode;
  pie?: ReactNode;
  children: ReactNode;
}) {
  return (
    <section className="section-view" aria-label={title}>
      <div className="section-header">
        <div><span className="card-kicker">GESTIÓN</span></div>
        {(exportar || action) && (
          <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
            {exportar}
            {action && (
              <button type="button" className="primary-btn" onClick={onAction}>
                <Plus size={16} /> {action}
              </button>
            )}
          </div>
        )}
      </div>
      {toolbar && <div className="filter-row">{toolbar}</div>}
      <div className="admin-card table-card">
        <div className="table-scroll">
          <table className="admin-table">{children}</table>
        </div>
      </div>
      {pie}
    </section>
  );
}

function Campo({ label, children, ancho = false }: { label: string; children: ReactNode; ancho?: boolean }) {
  return <label className="admin-field" style={ancho ? { gridColumn: "1 / -1" } : undefined}><span>{label}</span>{children}</label>;
}

function Dialogo({
  title,
  subtitle,
  onClose,
  closeOnBackdrop = false,
  children,
}: {
  title: string;
  subtitle: string;
  onClose: () => void;
  closeOnBackdrop?: boolean;
  children: ReactNode;
}) {
  // .admin-main crea su propio contexto de apilamiento (z-index: 1), así que un modal montado ahí
  // queda por debajo del header y del sidebar. Se monta en .deportivo-admin, igual que los modales
  // de Admin.tsx (kits, eventos, resultados…), que conserva el modo oscuro y las variables del panel.
  const destino = document.querySelector(".deportivo-admin") ?? document.body;
  return createPortal(
    <div className="admin-modal-backdrop" onMouseDown={(e) => {
      if (closeOnBackdrop && e.target === e.currentTarget) onClose();
    }}>
      <div className="admin-modal" role="dialog" aria-modal="true" aria-label={title}>
        <div className="admin-modal-head">
          <div><h2>{title}</h2><p>{subtitle}</p></div>
          <button type="button" title="Cerrar" className="icon-btn" onClick={onClose} aria-label="Cerrar">
            <X size={19} />
          </button>
        </div>
        {children}
      </div>
    </div>,
    destino,
  );
}

function AccionesFormulario({
  guardando,
  onCancel,
  textoGuardar,
  textoProcesando = "Guardando…",
}: {
  guardando: boolean;
  onCancel: () => void;
  textoGuardar: string;
  textoProcesando?: string;
}) {
  return (
    <div className="modal-actions">
      <button type="button" className="secondary-btn" disabled={guardando} onClick={onCancel}>Cancelar</button>
      <button type="submit" className="primary-btn" disabled={guardando}>
        {guardando ? textoProcesando : textoGuardar}
      </button>
    </div>
  );
}

export type OpcionPatrocinio = { value: string; label: string; descripcion: string };

export const NIVELES_PATROCINIO: OpcionPatrocinio[] = [
  { value: "oro", label: "Oro", descripcion: "Logo grande en la meta, en la camiseta y en la página del evento." },
  { value: "plata", label: "Plata", descripcion: "Logo mediano en la camiseta y en la página del evento." },
  { value: "bronce", label: "Bronce", descripcion: "Logo pequeño solo en la página del evento." },
  { value: "aliado", label: "Aliado", descripcion: "Apoyo puntual, sin lugar fijo para el logo." },
];

export const TIPOS_APORTE: OpcionPatrocinio[] = [
  { value: "economico", label: "Económico", descripcion: "Aporta dinero al evento." },
  { value: "especie", label: "En especie", descripcion: "Aporta productos: camisetas, bebidas, premios." },
  { value: "logistico", label: "Logístico", descripcion: "Aporta servicios: transporte, carpas, sonido." },
];

/** Valor del filtro por evento para ver solo los patrocinadores sin ningún evento. */
const FILTRO_SIN_EVENTO = "__sin_evento";

export const etiquetaNivel = (valor?: string | null) => NIVELES_PATROCINIO.find((n) => n.value === valor)?.label ?? "";
export const etiquetaTipo = (valor: string) => TIPOS_APORTE.find((tipo) => tipo.value === valor)?.label ?? valor;
/** El backend guarda los tipos de aporte de cada evento como texto separado por comas. */
export const tiposDePivot = (valor?: string | null) => (valor ? valor.split(",").filter(Boolean) : []);

type CampoTextoPatrocinador = "nombre_p" | "logo_p" | "telefono_p" | "correo_p" | "pagina_web_p" | "estado_p";

/** Tarjetas con descripción: una sola opción (nivel) o varias (tipo de aporte). */
export function TarjetasOpcion({
  opciones,
  seleccion,
  multiple = false,
  compacta = false,
  etiqueta,
  onElegir,
}: {
  opciones: OpcionPatrocinio[];
  seleccion: string[];
  multiple?: boolean;
  compacta?: boolean;
  etiqueta: string;
  onElegir: (valor: string) => void;
}) {
  return (
    <div className={`ptc-grupo ${compacta ? "ptc-grupo--compacto" : ""}`} role={multiple ? "group" : "radiogroup"} aria-label={etiqueta}>
      {opciones.map((opcion) => {
        const activa = seleccion.includes(opcion.value);
        return (
          <button
            key={opcion.value}
            type="button"
            role={multiple ? "checkbox" : "radio"}
            aria-checked={activa}
            className={`ptc-tarjeta ${activa ? "ptc-tarjeta--activa" : ""}`}
            onClick={() => onElegir(opcion.value)}
          >
            <span className="ptc-tarjeta-nombre">
              <span className={`ptc-marca ${multiple ? "ptc-marca--caja" : ""}`} aria-hidden="true" />
              {opcion.label}
            </span>
            <span className="ptc-tarjeta-desc">{opcion.descripcion}</span>
          </button>
        );
      })}
    </div>
  );
}

export function PatrocinadorForm({
  item,
  eventos,
  ocultarEventos = false,
  onClose,
  onSave,
  notify,
}: {
  item?: Patrocinador;
  eventos: EventoOpcion[];
  /** Al crearlo desde el formulario de un evento, los eventos se eligen allá, no aquí. */
  ocultarEventos?: boolean;
  onClose: () => void;
  onSave: (datos: Record<string, unknown>) => Promise<boolean>;
  notify: Avisar;
}) {
  const llaveBorrador = `${DRAFT_PREFIX}patrocinador-v3:${item?.id_p ?? "nuevo"}`;
  const [form, setForm] = usePersistentState(llaveBorrador, {
    nombre_p: item?.nombre_p ?? "",
    logo_p: item?.logo_p ?? "",
    telefono_p: item?.telefono_p ?? "",
    correo_p: item?.correo_p ?? "",
    pagina_web_p: item?.pagina_web_p ?? "",
    estado_p: item?.estado_p ?? "activo",
    // Eventos que reciben el patrocinio: en cada uno, su nivel, sus tipos de aporte y un detalle.
    asignaciones: (item?.eventos ?? []).map((e) => ({
      id_e: e.id_e,
      nivel: e.pivot?.nivel ?? "",
      tipos: tiposDePivot(e.pivot?.tipos_aporte),
      detalle: e.pivot?.detalle ?? "",
    })),
  });
  const [guardando, setGuardando] = useState(false);
  const [subiendoLogo, setSubiendoLogo] = useState(false);
  const [arrastrandoLogo, setArrastrandoLogo] = useState(false);
  const [errorLogo, setErrorLogo] = useState(false);
  const logoInputRef = useRef<HTMLInputElement>(null);
  const set = (key: CampoTextoPatrocinador, value: string) => setForm((f) => ({ ...f, [key]: value }));
  const nombreEvento = (id: number) =>
    eventos.find((ev) => ev.id === id)?.nombre ?? item?.eventos?.find((ev) => ev.id_e === id)?.nombre_e ?? `Evento ${id}`;
  const limpiarAsignacion = (id: number) => limpiarCampoValidacion(document.querySelector(`[data-validacion="asignacion-${id}"]`));
  const alternarEvento = (id: number) =>
    setForm((f) => ({
      ...f,
      asignaciones: f.asignaciones.some((a) => a.id_e === id)
        ? f.asignaciones.filter((a) => a.id_e !== id)
        : [...f.asignaciones, { id_e: id, nivel: "", tipos: [] as string[], detalle: "" }],
    }));
  const cambiarAsignacion = (id: number, cambios: Partial<{ nivel: string; tipos: string[]; detalle: string }>) =>
    setForm((f) => ({ ...f, asignaciones: f.asignaciones.map((a) => (a.id_e === id ? { ...a, ...cambios } : a)) }));
  const elegirNivelEvento = (id: number, nivel: string) => {
    cambiarAsignacion(id, { nivel });
    limpiarAsignacion(id);
  };
  const alternarTipoEvento = (id: number, tipo: string) => {
    setForm((f) => ({
      ...f,
      asignaciones: f.asignaciones.map((a) => (a.id_e === id
        ? { ...a, tipos: a.tipos.includes(tipo) ? a.tipos.filter((t) => t !== tipo) : [...a.tipos, tipo] }
        : a)),
    }));
    limpiarAsignacion(id);
  };
  const cerrar = () => { clearDraft(llaveBorrador); onClose(); };

  const subirLogo = async (archivo?: File) => {
    if (!archivo || subiendoLogo) return;
    if (!["image/jpeg", "image/png", "image/webp"].includes(archivo.type)) {
      notify("El logo debe ser una imagen JPG, PNG o WEBP.", "error");
      return;
    }

    setSubiendoLogo(true);
    setErrorLogo(false);
    try {
      const imagen = await prepararImagen(archivo);
      if (imagen.size > 8 * 1024 * 1024) {
        notify("El logo no debe superar 8 MB.", "error");
        return;
      }
      const datos = new FormData();
      datos.append("imagen", imagen);
      const respuesta = await apiFetch("/deportivo/imagenes", { method: "POST", body: datos });
      set("logo_p", respuesta.url);
      limpiarCampoValidacion(document.querySelector('[data-validacion="logo-patrocinador"]'));
    } catch (err) {
      notify(err instanceof Error ? err.message : "No se pudo subir el logo.", "error");
    } finally {
      setSubiendoLogo(false);
      if (logoInputRef.current) logoInputRef.current.value = "";
    }
  };

  const submit = async (e: FormEvent) => {
    if (guardando) {
      e.preventDefault();
      return;
    }
    if (subiendoLogo) {
      e.preventDefault();
      notify("Espera a que termine de subir el logo antes de guardar.", "error");
      return;
    }
    const camposAdicionales = [
      ...(form.logo_p ? [] : [{
        etiqueta: "Logo (imagen)",
        elemento: e.currentTarget.querySelector<HTMLElement>('[data-validacion="logo-patrocinador"]'),
      }]),
      ...form.asignaciones
        .filter((a) => !a.nivel || !a.tipos.length)
        .map((a) => ({
          etiqueta: `Nivel y tipo de aporte en ${nombreEvento(a.id_e)}`,
          elemento: e.currentTarget.querySelector<HTMLElement>(`[data-validacion="asignacion-${a.id_e}"]`),
        })),
    ];
    if (!validarFormularioDeportivo(e, notify, camposAdicionales)) return;
    setGuardando(true);
    const guardado = await onSave({
      nombre_p: form.nombre_p.trim(),
      logo_p: form.logo_p.trim() || null,
      telefono_p: form.telefono_p.trim() || null,
      correo_p: form.correo_p.trim() || null,
      pagina_web_p: form.pagina_web_p.trim() || null,
      estado_p: form.estado_p,
      eventos: form.asignaciones.map((a) => ({
        evento_id_e: a.id_e,
        nivel: a.nivel,
        tipos_aporte: TIPOS_APORTE.map((tipo) => tipo.value).filter((valor) => a.tipos.includes(valor)),
        detalle: a.detalle.trim() || null,
      })),
    });
    setGuardando(false);
    if (guardado) cerrar();
  };

  return (
    <Dialogo
      title={item ? "Editar patrocinador" : "Nuevo patrocinador"}
      subtitle="Los datos se guardan en el catálogo de patrocinadores."
      onClose={cerrar}
    >
      <form className="modal-form" onSubmit={submit} noValidate>
        <div className="form-grid">
          <Campo label="Nombre">
            <input required maxLength={100} value={form.nombre_p} onChange={(e) => set("nombre_p", capitalizeFirst(soloLetras(e.target.value, 100)))} />
          </Campo>
          <Campo label="Estado">
            <select required value={form.estado_p} onChange={(e) => set("estado_p", e.target.value)}>
              <option value="activo">Activo</option>
              <option value="inactivo">Inactivo</option>
              <option value="inhabilitado">Inhabilitado</option>
            </select>
          </Campo>
          <Campo label="Logo (imagen) *" ancho>
            <div data-validacion="logo-patrocinador">
              <div
                className={`admin-dropzone ${arrastrandoLogo ? "is-dragover" : ""} ${subiendoLogo ? "is-uploading" : ""}`}
                onClick={() => !subiendoLogo && logoInputRef.current?.click()}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    logoInputRef.current?.click();
                  }
                }}
                onDragOver={(e) => { e.preventDefault(); if (!subiendoLogo) setArrastrandoLogo(true); }}
                onDragLeave={() => setArrastrandoLogo(false)}
                onDrop={(e) => {
                  e.preventDefault();
                  setArrastrandoLogo(false);
                  void subirLogo(e.dataTransfer.files?.[0]);
                }}
                role="button"
                tabIndex={0}
                aria-label={form.logo_p ? "Cambiar logo del patrocinador" : "Seleccionar logo del patrocinador"}
              >
                <input
                  ref={logoInputRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  aria-label="Seleccionar imagen del logo"
                  disabled={subiendoLogo}
                  hidden
                  onChange={(e) => void subirLogo(e.target.files?.[0])}
                />
                {form.logo_p && !errorLogo ? (
                  <div className="admin-dropzone-preview">
                    <img
                      src={form.logo_p}
                      alt="Vista previa del logo del patrocinador"
                      onError={() => setErrorLogo(true)}
                    />
                    {subiendoLogo && <div className="admin-dropzone-overlay"><Loader2 size={20} className="admin-spin" /></div>}
                    <div className="admin-dropzone-preview-actions">
                      <button
                        type="button"
                        className="secondary-btn"
                        disabled={subiendoLogo}
                        onClick={(e) => { e.stopPropagation(); logoInputRef.current?.click(); }}
                      >
                        <Upload size={13} /> Cambiar
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="admin-dropzone-empty">
                    {subiendoLogo ? <Loader2 size={22} className="admin-spin" /> : <ImagePlus size={22} />}
                    <span>{subiendoLogo ? "Subiendo…" : "Haz clic o arrastra una imagen aquí"}</span>
                    {!subiendoLogo && <small>JPG, PNG o WEBP · máx. 8 MB</small>}
                  </div>
                )}
              </div>
              {errorLogo && form.logo_p && !subiendoLogo && (
                <small className="field-hint field-hint-warn">No se pudo cargar ese logo. Selecciona una imagen nueva.</small>
              )}
            </div>
          </Campo>
          <Campo label="Teléfono">
            <input required type="tel" maxLength={15} value={form.telefono_p} onChange={(e) => set("telefono_p", e.target.value)} />
          </Campo>
          <Campo label="Correo">
            <input required type="email" maxLength={80} value={form.correo_p} onChange={(e) => set("correo_p", e.target.value)} />
          </Campo>
          <Campo label="Página web">
            <input maxLength={120} value={form.pagina_web_p} onChange={(e) => set("pagina_web_p", e.target.value)} placeholder="https://…" />
          </Campo>
          {!ocultarEventos && <div className="admin-field ptc-campo">
            <span>Eventos que reciben el patrocinio</span>
            <small className="ptc-ayuda">Opcional. Marca un evento y elige el nivel y el tipo de aporte para ese evento.</small>
            {!eventos.length ? (
              <small className="ptc-ayuda">Todavía no hay eventos creados.</small>
            ) : (
              <div className="ptc-eventos" role="group" aria-label="Eventos del patrocinio">
                {eventos.map((evento) => {
                  const activo = form.asignaciones.some((a) => a.id_e === evento.id);
                  return (
                    <button
                      key={evento.id}
                      type="button"
                      aria-pressed={activo}
                      className={`ptc-chip ${activo ? "ptc-chip--activo" : ""}`}
                      onClick={() => alternarEvento(evento.id)}
                    >
                      {evento.nombre}
                    </button>
                  );
                })}
              </div>
            )}
            {form.asignaciones.length > 0 && (
              <ul className="ptc-asignaciones">
                {form.asignaciones.map((asignacion) => {
                  const nombre = nombreEvento(asignacion.id_e);
                  return (
                    <li key={asignacion.id_e} className="ptc-asignacion" data-validacion={`asignacion-${asignacion.id_e}`}>
                      <div className="ptc-asignacion-cab">
                        <strong>{nombre}</strong>
                        <button type="button" className="ptc-quitar" aria-label={`Quitar ${nombre}`} onClick={() => alternarEvento(asignacion.id_e)}>
                          <X size={14} />
                        </button>
                      </div>
                      <span className="ptc-sublabel">Nivel *</span>
                      <TarjetasOpcion
                        compacta
                        opciones={NIVELES_PATROCINIO}
                        seleccion={asignacion.nivel ? [asignacion.nivel] : []}
                        etiqueta={`Nivel en ${nombre}`}
                        onElegir={(valor) => elegirNivelEvento(asignacion.id_e, valor)}
                      />
                      <span className="ptc-sublabel">Tipo de aporte * (puedes marcar más de uno)</span>
                      <TarjetasOpcion
                        compacta
                        multiple
                        opciones={TIPOS_APORTE}
                        seleccion={asignacion.tipos}
                        etiqueta={`Tipo de aporte en ${nombre}`}
                        onElegir={(valor) => alternarTipoEvento(asignacion.id_e, valor)}
                      />
                      <input
                        maxLength={255}
                        value={asignacion.detalle}
                        placeholder="Qué aporta en este evento (opcional)"
                        aria-label={`Detalle del aporte en ${nombre}`}
                        onChange={(e) => cambiarAsignacion(asignacion.id_e, { detalle: capitalizeFirst(e.target.value) })}
                      />
                    </li>
                  );
                })}
              </ul>
            )}
          </div>}
        </div>
        <AccionesFormulario
          guardando={guardando || subiendoLogo}
          onCancel={cerrar}
          textoGuardar={item ? "Guardar cambios" : "Crear patrocinador"}
          textoProcesando={subiendoLogo ? "Subiendo logo…" : "Guardando…"}
        />
      </form>
    </Dialogo>
  );
}

export function RutaForm({
  item,
  eventos,
  eventoInicialId = "",
  eventosConRuta = {},
  claveBorrador,
  onClose,
  onSave,
  onCreada,
  notify,
}: {
  item?: RutaEvento;
  eventos: EventoOpcion[];
  eventoInicialId?: string;
  /** id del evento → nombre de la ruta que ya tiene asignada. Un evento solo puede tener una ruta. */
  eventosConRuta?: Record<number, string>;
  /** Distingue el borrador cuando la ruta se crea desde el formulario de un evento. */
  claveBorrador?: string;
  onClose: () => void;
  onSave: (datos: Record<string, unknown>) => Promise<boolean | RutaEvento>;
  onCreada?: (ruta: RutaEvento) => void;
  notify: Avisar;
}) {
  // Ocupado = ya tiene otra ruta. El evento de la ruta que se está editando no cuenta.
  const eventoOcupado = (id: string | number | null | undefined) =>
    id != null && id !== "" && Number(id) !== item?.id_e && eventosConRuta[Number(id)] !== undefined;

  const llaveBorrador = `${DRAFT_PREFIX}ruta:${item?.id_re ?? claveBorrador ?? "nuevo"}`;
  const [form, setForm] = usePersistentState(llaveBorrador, {
    id_e: item?.id_e == null ? (eventoOcupado(eventoInicialId) ? "" : eventoInicialId) : String(item.id_e),
    nombre_re: item?.nombre_re ?? "",
    estado_re: item?.estado_re ?? "activo",
    distancia_re: item?.distancia_re ?? "",
    desnivel_re: item?.desnivel_re ?? "",
    descripcion_re: item?.descripcion_re ?? "",
    archivo_gpx_re: item?.archivo_gpx_re ?? "",
  });
  const [guardando, setGuardando] = useState(false);
  const [subiendoGpx, setSubiendoGpx] = useState(false);
  const gpxInputRef = useRef<HTMLInputElement>(null);
  const set = (key: keyof typeof form, value: string) => setForm((f) => ({ ...f, [key]: value }));
  const cerrar = () => { clearDraft(llaveBorrador); onClose(); };

  const subirGpx = async (archivo?: File) => {
    if (!archivo || subiendoGpx) return;
    if (!/\.gpx$/i.test(archivo.name)) {
      notify("El archivo debe ser un .gpx.", "error");
      return;
    }
    if (archivo.size > MAX_GPX_MB * 1024 * 1024) {
      notify(`El archivo GPX no debe superar ${MAX_GPX_MB} MB.`, "error");
      return;
    }
    setSubiendoGpx(true);
    try {
      const datos = new FormData();
      datos.append("gpx", archivo);
      const respuesta = await apiFetch("/deportivo/gpx", { method: "POST", body: datos });
      set("archivo_gpx_re", respuesta.url ?? respuesta.path);
    } catch (err) {
      notify(err instanceof Error ? err.message : "No se pudo subir el archivo GPX.", "error");
    } finally {
      setSubiendoGpx(false);
      if (gpxInputRef.current) gpxInputRef.current.value = "";
    }
  };

  const submit = async (e: FormEvent) => {
    if (subiendoGpx) {
      e.preventDefault();
      notify("Espera a que termine de subir el archivo GPX antes de guardar.", "error");
      return;
    }
    if (!validarFormularioDeportivo(e, notify)) return;
    if (eventoOcupado(form.id_e)) {
      e.preventDefault();
      notify(`Ese evento ya tiene la ruta "${eventosConRuta[Number(form.id_e)]}". Edítala o elimínala para asignar otra.`, "error");
      return;
    }
    if (guardando) return;
    setGuardando(true);
    const guardado = await onSave({
      id_e: form.id_e ? Number(form.id_e) : null,
      nombre_re: form.nombre_re.trim(),
      estado_re: form.estado_re,
      distancia_re: form.distancia_re.trim() || null,
      desnivel_re: form.desnivel_re.trim() || null,
      descripcion_re: form.descripcion_re.trim() || null,
      archivo_gpx_re: form.archivo_gpx_re.trim() || null,
    });
    setGuardando(false);
    if (guardado) {
      if (typeof guardado === "object") onCreada?.(guardado);
      cerrar();
    }
  };

  return (
    <Dialogo
      title={item ? "Editar ruta" : "Nueva ruta"}
      subtitle="Puedes guardar la ruta sin asignarla o vincularla a un evento."
      onClose={cerrar}
    >
      <form className="modal-form" onSubmit={submit} noValidate>
        <div className="form-grid">
          <Campo label="Nombre">
            <input required maxLength={100} value={form.nombre_re} onChange={(e) => set("nombre_re", capitalizeFirst(soloLetras(e.target.value, 100)))} />
          </Campo>
          <Campo label="Evento asociado (opcional)">
            <select value={form.id_e} onChange={(e) => set("id_e", e.target.value)}>
              <option value="">Sin asignar</option>
              {eventos.map((evento) => {
                const ocupado = eventoOcupado(evento.id);
                return (
                  <option key={evento.id} value={evento.id} disabled={ocupado}>
                    {evento.nombre}{ocupado ? ` — ya tiene ruta (${eventosConRuta[evento.id]})` : ""}
                  </option>
                );
              })}
            </select>
            {eventos.some((evento) => eventoOcupado(evento.id)) && (
              <small className="field-hint">Cada evento tiene una sola ruta. Los que ya la tienen aparecen deshabilitados.</small>
            )}
          </Campo>
          <Campo label="Estado">
            <select required value={form.estado_re} onChange={(e) => set("estado_re", e.target.value)}>
              <option value="activo">Activo</option>
              <option value="inactivo">Inactivo</option>
              <option value="deshabilitado">Deshabilitado</option>
            </select>
          </Campo>
          <Campo label="Distancia">
            <input required maxLength={45} value={form.distancia_re} onChange={(e) => set("distancia_re", capitalizeFirst(e.target.value))} placeholder="Ej. 25 km" />
          </Campo>
          <Campo label="Desnivel">
            <input required maxLength={45} value={form.desnivel_re} onChange={(e) => set("desnivel_re", capitalizeFirst(e.target.value))} placeholder="Ej. 850 m" />
          </Campo>
          <Campo label="Archivo GPX (sube un archivo o pega una URL)">
            <div style={{ display: "flex", gap: 8 }}>
              <input
                style={{ flex: 1, minWidth: 0 }}
                maxLength={255}
                value={form.archivo_gpx_re}
                onChange={(e) => set("archivo_gpx_re", e.target.value)}
                placeholder="https://… o rutas/archivo.gpx"
                disabled={subiendoGpx}
              />
              <input
                ref={gpxInputRef}
                type="file"
                accept=".gpx,application/gpx+xml,application/xml,text/xml"
                aria-label="Seleccionar archivo GPX"
                hidden
                onChange={(e) => void subirGpx(e.target.files?.[0])}
              />
              <button
                type="button"
                className="secondary-btn"
                disabled={subiendoGpx}
                onClick={() => gpxInputRef.current?.click()}
              >
                {subiendoGpx ? <Loader2 size={14} className="admin-spin" /> : <Upload size={14} />}
                {subiendoGpx ? "Subiendo…" : "Subir .gpx"}
              </button>
            </div>
          </Campo>
          <Campo label="Descripción" ancho>
            <textarea required maxLength={255} rows={3} value={form.descripcion_re} onChange={(e) => set("descripcion_re", capitalizeFirst(e.target.value))} />
          </Campo>
        </div>
        <AccionesFormulario guardando={guardando} onCancel={cerrar} textoGuardar={item ? "Guardar cambios" : "Crear ruta"} />
      </form>
    </Dialogo>
  );
}

export function EstacionForm({
  item,
  eventos,
  eventoInicialId = "",
  claveBorrador,
  onClose,
  onSave,
  notify,
}: {
  item?: Estacion;
  eventos: EventoOpcion[];
  eventoInicialId?: string;
  /** Distingue el borrador cuando la estación se crea desde el formulario de un evento. */
  claveBorrador?: string;
  onClose: () => void;
  onSave: (datos: Record<string, unknown>) => Promise<boolean>;
  notify: Avisar;
}) {
  const llaveBorrador = `${DRAFT_PREFIX}estacion:${item?.id_est ?? claveBorrador ?? "nuevo"}`;
  const [form, setForm] = usePersistentState(llaveBorrador, {
    id_e: String(item?.id_e ?? eventoInicialId),
    nombre_est: item?.nombre_est ?? "",
    tipo_est: item?.tipo_est ?? "general",
    kilometro_est: item?.kilometro_est?.match(/[\d.,]+/)?.[0]?.replace(",", ".") ?? "",
    latitud_est: item?.latitud_est == null ? "" : String(item.latitud_est),
    longitud_est: item?.longitud_est == null ? "" : String(item.longitud_est),
    descripcion_pest: item?.descripcion_pest ?? "",
    estado_est: item?.estado_est ?? "activa",
  });
  const [guardando, setGuardando] = useState(false);
  const set = (key: keyof typeof form, value: string) => setForm((f) => ({ ...f, [key]: value }));
  const cerrar = () => { clearDraft(llaveBorrador); onClose(); };
  const eventoSeleccionado = eventos.find((evento) => String(evento.id) === form.id_e);
  const distanciaMaxima = eventoSeleccionado?.distancia?.match(/[\d.,]+/)?.[0]?.replace(",", ".");

  const submit = async (e: FormEvent) => {
    if (!validarFormularioDeportivo(e, notify)) return;
    e.preventDefault();
    if (guardando) return;
    setGuardando(true);
    const guardado = await onSave({
      id_e: Number(form.id_e),
      nombre_est: form.nombre_est.trim(),
      tipo_est: form.tipo_est,
      kilometro_est: form.kilometro_est === "" ? null : Number(form.kilometro_est),
      latitud_est: form.latitud_est === "" ? null : Number(form.latitud_est),
      longitud_est: form.longitud_est === "" ? null : Number(form.longitud_est),
      descripcion_pest: form.descripcion_pest.trim() || null,
      estado_est: form.estado_est,
    });
    setGuardando(false);
    if (guardado) cerrar();
  };

  return (
    <Dialogo
      title={item ? "Editar estación" : "Nueva estación"}
      subtitle="La estación quedará asociada al evento seleccionado."
      onClose={cerrar}
    >
      <form className="modal-form" onSubmit={submit} noValidate>
        <div className="form-grid">
          <Campo label="Evento">
            <select required value={form.id_e} onChange={(e) => { set("id_e", e.target.value); set("kilometro_est", ""); }}>
              <option value="">Selecciona un evento</option>
              {eventos.map((evento) => <option key={evento.id} value={evento.id}>{evento.nombre}</option>)}
            </select>
          </Campo>
          <Campo label="Nombre">
            <input required maxLength={100} value={form.nombre_est} onChange={(e) => set("nombre_est", capitalizeFirst(soloLetras(e.target.value, 100)))} />
          </Campo>
          <Campo label="Tipo">
            <select required value={form.tipo_est} onChange={(e) => set("tipo_est", e.target.value)}>
              {TIPOS_ESTACION.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
            </select>
          </Campo>
          <Campo label={distanciaMaxima ? `Kilómetro (máximo ${distanciaMaxima} km)` : "Kilómetro (opcional)"}>
            <input type="number" min="0" max={distanciaMaxima} step="0.1" required={!!distanciaMaxima} value={form.kilometro_est} onChange={(e) => set("kilometro_est", e.target.value)} placeholder="Ej. 12.5" />
          </Campo>
          <Campo label="Latitud">
            <input required type="number" min="-90" max="90" step="any" value={form.latitud_est} onChange={(e) => set("latitud_est", e.target.value)} />
          </Campo>
          <Campo label="Longitud">
            <input required type="number" min="-180" max="180" step="any" value={form.longitud_est} onChange={(e) => set("longitud_est", e.target.value)} />
          </Campo>
          <Campo label="Estado">
            <select required value={form.estado_est} onChange={(e) => set("estado_est", e.target.value)}>
              <option value="activa">Activa</option>
              <option value="inactiva">Inactiva</option>
              <option value="cerrada">Cerrada</option>
            </select>
          </Campo>
          <Campo label="Descripción" ancho>
            <textarea required maxLength={255} rows={3} value={form.descripcion_pest} onChange={(e) => set("descripcion_pest", capitalizeFirst(e.target.value))} />
          </Campo>
        </div>
        <AccionesFormulario guardando={guardando} onCancel={cerrar} textoGuardar={item ? "Guardar cambios" : "Crear estación"} />
      </form>
    </Dialogo>
  );
}

export default function AdminCatalogos({
  seccion,
  eventos,
  search,
  notify,
  confirmar,
  puedeEditar,
  puedeEliminar,
  onCambio,
}: {
  seccion: CatalogoDeportivo;
  eventos: EventoOpcion[];
  search: string;
  notify: Avisar;
  confirmar: (opciones: OpcionesConfirmacion) => Promise<boolean>;
  puedeEditar: boolean;
  puedeEliminar: boolean;
  /** Se llama tras guardar o eliminar un patrocinador, para que el panel recargue los eventos. */
  onCambio?: () => void | Promise<void>;
}) {
  const [patrocinadores, setPatrocinadores] = useState<Patrocinador[]>([]);
  const [filtroEventoPatrocinador, setFiltroEventoPatrocinador] = useState("");
  const [filtroNivelPatrocinador, setFiltroNivelPatrocinador] = useState("");
  const [filtroTipoPatrocinador, setFiltroTipoPatrocinador] = useState("");
  const [filtroEstadoPatrocinador, setFiltroEstadoPatrocinador] = useState("");
  const [rutas, setRutas] = useState<RutaEvento[]>([]);
  const [estaciones, setEstaciones] = useState<Estacion[]>([]);
  // Arranca ya con un evento elegido (el primero) para no mostrar la pantalla vacía.
  const [eventoId, setEventoId] = useState(() =>
    seccion === "rutas" ? "__sin_asignar" : eventos[0] ? String(eventos[0].id) : "");
  // Los modales abiertos sobreviven a una recarga (junto con lo escrito en sus formularios).
  const [modal, setModal] = usePersistentState<ModalState>(`admin_catalogo_modal:${seccion}`, null);
  const [cargando, setCargando] = useState(true);
  const [errorCarga, setErrorCarga] = useState("");
  const [recarga, setRecarga] = useState(0);
  const [pagina, setPagina] = useState(1);
  const [verGpx, setVerGpx] = useState<{ gpx: string; nombre: string } | null>(null);
  // Qué ruta tiene asignada cada evento (un evento solo puede tener una).
  const [rutaPorEvento, setRutaPorEvento] = useState<Record<string, RutaEvento>>({});

  useEffect(() => {
    if (!eventos.length) {
      setEventoId(seccion === "rutas" ? "__sin_asignar" : "");
      return;
    }
    setEventoId((actual) => actual === "__sin_asignar" || eventos.some((evento) => String(evento.id) === actual)
      ? actual
      : String(eventos[0].id));
  }, [eventos, seccion]);

  useEffect(() => {
    let vigente = true;
    if ((seccion === "estaciones" || seccion === "rutas") && !eventoId) {
      setRutas([]);
      setEstaciones([]);
      setCargando(false);
      return () => { vigente = false; };
    }

    const ruta = seccion === "patrocinadores"
      ? "/patrocinadores"
      : seccion === "rutas" && eventoId === "__sin_asignar"
        ? "/rutas-disponibles?per_page=200"
        : `/eventos/${eventoId}/${seccion}`;
    setCargando(true);
    setErrorCarga("");
    const cargar = async () => {
      if (seccion === "patrocinadores") {
        setPatrocinadores(await listarTodo<Patrocinador>(ruta));
      } else if (seccion === "rutas") {
        setRutas(await listarTodo<RutaEvento>(ruta));
      } else {
        setEstaciones(await listarTodo<Estacion>(ruta));
      }
    };
    cargar()
      .then(() => {
        if (!vigente) return;
      })
      .catch((err: unknown) => {
        if (!vigente) return;
        const mensaje = err instanceof Error ? err.message : "No se pudieron cargar los datos.";
        setErrorCarga(mensaje);
        notify(mensaje, "error");
      })
      .finally(() => { if (vigente) setCargando(false); });
    return () => { vigente = false; };
  }, [seccion, eventoId, recarga, notify]);

  useEffect(() => {
    if (seccion !== "rutas" || !eventos.length) {
      setRutaPorEvento({});
      return;
    }
    let vigente = true;
    Promise.all(
      eventos.map(async (evento) => {
        try {
          const respuesta: Paginated<RutaEvento> = await apiFetch(`/eventos/${evento.id}/rutas?per_page=1&page=1`);
          const ruta = Array.isArray(respuesta.data) ? respuesta.data[0] : undefined;
          return ruta ? ([evento.id, ruta] as const) : null;
        } catch {
          return null;
        }
      }),
    ).then((pares) => {
      if (!vigente) return;
      setRutaPorEvento(Object.fromEntries(pares.filter((par): par is readonly [number, RutaEvento] => par !== null)));
    });
    return () => { vigente = false; };
  }, [seccion, eventos, recarga]);

  const eventosConRuta = useMemo(
    () => Object.fromEntries(Object.entries(rutaPorEvento).map(([id, ruta]) => [id, ruta.nombre_re])) as Record<number, string>,
    [rutaPorEvento],
  );

  const q = normalizar(search.trim());
  const visiblesPatrocinadores = useMemo(
    () => patrocinadores.filter((p) => {
      if (q && !coincideBusqueda(`${p.nombre_p} ${p.correo_p ?? ""} ${p.telefono_p ?? ""} ${(p.eventos ?? []).map((e) => `${e.nombre_e} ${etiquetaNivel(e.pivot?.nivel)} ${tiposDePivot(e.pivot?.tipos_aporte).map(etiquetaTipo).join(" ")}`).join(" ")}`, search)) return false;
      if (filtroEstadoPatrocinador && (p.estado_p ?? "activo") !== filtroEstadoPatrocinador) return false;
      const asignaciones = p.eventos ?? [];
      if (filtroEventoPatrocinador === FILTRO_SIN_EVENTO) return asignaciones.length === 0 && !filtroNivelPatrocinador && !filtroTipoPatrocinador;
      // Evento, nivel y tipo se miran juntos: tiene que haber un mismo evento que cumpla los que se elijan.
      if (!filtroEventoPatrocinador && !filtroNivelPatrocinador && !filtroTipoPatrocinador) return true;
      return asignaciones.some((a) =>
        (!filtroEventoPatrocinador || String(a.id_e) === filtroEventoPatrocinador)
        && (!filtroNivelPatrocinador || a.pivot?.nivel === filtroNivelPatrocinador)
        && (!filtroTipoPatrocinador || tiposDePivot(a.pivot?.tipos_aporte).includes(filtroTipoPatrocinador)));
    }).sort((a, b) => b.id_p - a.id_p), // los más recientes primero
    [patrocinadores, q, filtroEventoPatrocinador, filtroNivelPatrocinador, filtroTipoPatrocinador, filtroEstadoPatrocinador],
  );
  const hayFiltrosPatrocinador = !!(filtroEventoPatrocinador || filtroNivelPatrocinador || filtroTipoPatrocinador || filtroEstadoPatrocinador);
  const limpiarFiltrosPatrocinador = () => {
    setFiltroEventoPatrocinador("");
    setFiltroNivelPatrocinador("");
    setFiltroTipoPatrocinador("");
    setFiltroEstadoPatrocinador("");
  };
  const visiblesRutas = useMemo(
    () => rutas.filter((r) => !q || coincideBusqueda(`${r.nombre_re} ${r.distancia_re ?? ""} ${r.desnivel_re ?? ""} ${r.estado_re ?? ""}`, search)),
    [rutas, q],
  );
  const visiblesEstaciones = useMemo(
    () => estaciones.filter((e) => !q || coincideBusqueda(`${e.nombre_est ?? ""} ${e.tipo_est} ${e.kilometro_est ?? ""} ${e.estado_est ?? ""} ${e.descripcion_pest ?? ""}`, search)),
    [estaciones, q],
  );

  /** Corta una lista en páginas de POR_PAGINA filas y devuelve la que se está viendo. */
  const paginar = <T,>(lista: T[]) => {
    const ultima = Math.max(1, Math.ceil(lista.length / POR_PAGINA));
    const actual = Math.min(Math.max(1, pagina), ultima);
    const desde = (actual - 1) * POR_PAGINA;
    return { items: lista.slice(desde, desde + POR_PAGINA), actual, ultima, total: lista.length };
  };
  const pagPatrocinadores = paginar(visiblesPatrocinadores);
  const pagRutas = paginar(visiblesRutas);
  const pagEstaciones = paginar(visiblesEstaciones);

  // Al buscar, filtrar o cambiar de evento se vuelve a la primera página.
  useEffect(() => { setPagina(1); }, [
    seccion, search, eventoId,
    filtroEventoPatrocinador, filtroNivelPatrocinador, filtroTipoPatrocinador, filtroEstadoPatrocinador,
  ]);

  const completarAccion = async (
    url: string,
    method: "POST" | "PUT" | "DELETE",
    datos: Record<string, unknown> | undefined,
    mensaje: string,
    cerrar = true,
  ) => {
    try {
      await apiFetch(url, {
        method,
        ...(datos ? { body: JSON.stringify(datos) } : {}),
      });
      notify(mensaje);
      if (cerrar) setModal(null);
      setRecarga((n) => n + 1);
      if (seccion === "patrocinadores") void onCambio?.();
      return true;
    } catch (err) {
      notify(err instanceof Error ? err.message : "No se pudo completar la acción.", "error");
      return false;
    }
  };

  const guardarPatrocinador = (datos: Record<string, unknown>) =>
    completarAccion(
      modal?.tipo === "patrocinador" && modal.item ? `/patrocinadores/${modal.item.id_p}` : "/patrocinadores",
      modal?.tipo === "patrocinador" && modal.item ? "PUT" : "POST",
      datos,
      modal?.tipo === "patrocinador" && modal.item ? "Patrocinador actualizado." : "Patrocinador creado.",
    );

  const guardarRuta = (datos: Record<string, unknown>) => {
    const item = modal?.tipo === "ruta" ? modal.item : undefined;
    const eventoRuta = datos.id_e ? Number(datos.id_e) : null;
    const rutaExistente = eventoRuta ? rutaPorEvento[eventoRuta] : undefined;
    if (rutaExistente && rutaExistente.id_re !== item?.id_re) {
      notify(`Ese evento ya tiene la ruta "${rutaExistente.nombre_re}". Edítala o elimínala para asignar otra.`, "error");
      return Promise.resolve(false);
    }
    const payload = { ...datos };
    if (item) {
      return completarAccion(
        `/rutas/${item.id_re}`,
        "PUT",
        payload,
        "Ruta actualizada.",
      );
    }

    delete payload.id_e;
    return completarAccion(
      eventoRuta ? `/eventos/${eventoRuta}/rutas` : "/rutas",
      "POST",
      payload,
      eventoRuta ? "Ruta creada y asignada al evento." : "Ruta creada sin asignar.",
    );
  };

  const guardarEstacion = (datos: Record<string, unknown>) => {
    const eventoEstacion = Number(datos.id_e || (eventoId === "__sin_asignar" ? "" : eventoId));
    if (!eventoEstacion) {
      notify("Selecciona un evento para guardar la estación.", "error");
      return Promise.resolve(false);
    }
    const item = modal?.tipo === "estacion" ? modal.item : undefined;
    const payload = { ...datos };
    delete payload.id_e;
    return completarAccion(
      item ? `/estaciones/${item.id_est}` : `/eventos/${eventoEstacion}/estaciones`,
      item ? "PUT" : "POST",
      item ? { ...payload, id_e: eventoEstacion } : payload,
      item ? "Estación actualizada." : "Estación creada.",
    );
  };

  const eliminar = async (registro: RegistroEliminable) => {
    const { tipo, item } = registro;
    const nombre = tipo === "patrocinador"
      ? item.nombre_p
      : tipo === "ruta" ? item.nombre_re : item.nombre_est ?? "esta estación";
    const asignacionesPatrocinador = tipo === "patrocinador" && item.eventos?.length
      ? " También se quitarán sus asignaciones a eventos."
      : "";
    const nombreEventoRuta = tipo === "ruta" && item.id_e != null
      ? item.evento?.nombre_e ?? eventos.find((evento) => evento.id === item.id_e)?.nombre
      : undefined;
    const avisoRuta = nombreEventoRuta
      ? ` Está asignada a "${nombreEventoRuta}", que quedará sin ruta hasta que le asignes otra.`
      : "";
    if (!(await confirmar({
      titulo: `Eliminar ${tipo}`,
      mensaje: `¿Eliminar "${nombre}"? Esta acción no se puede deshacer.${asignacionesPatrocinador}${avisoRuta}`,
      confirmar: "Eliminar",
      tipo: "peligro",
    }))) return;
    const id = tipo === "patrocinador"
      ? item.id_p
      : tipo === "ruta" ? item.id_re : item.id_est;
    const base = tipo === "patrocinador" ? "patrocinadores" : tipo === "ruta" ? "rutas" : "estaciones";
    const eliminado = await completarAccion(`/${base}/${id}`, "DELETE", undefined, `${humanizar(tipo)} eliminado.`);
    if (eliminado && tipo === "ruta") {
      // Se libera el evento al instante, sin esperar a que termine la recarga.
      setRutas((actuales) => actuales.filter((ruta) => ruta.id_re !== item.id_re));
      setRutaPorEvento((actual) => Object.fromEntries(
        Object.entries(actual).filter(([, ruta]) => ruta.id_re !== item.id_re),
      ));
    }
  };

  const nombreSeccion = seccion === "patrocinadores" ? "Patrocinadores" : seccion === "rutas" ? "Rutas de eventos" : "Estaciones de eventos";
  const opcionesEventos: EventoOpcion[] = eventos.map((evento) => ({ id: evento.id, nombre: evento.nombre, distancia: evento.distancia }));
  const sinEventos = seccion === "estaciones" && !eventos.length;
  const eventoNumero = eventoId && eventoId !== "__sin_asignar" ? Number(eventoId) : null;
  const rutaDelEvento = seccion === "rutas" && eventoNumero != null
    ? rutaPorEvento[eventoNumero] ?? (!cargando ? rutas.find((ruta) => ruta.id_e === eventoNumero) : undefined)
    : undefined;
  const toolbarPatrocinadores = (
    <>
      <select className="admin-select" value={filtroEventoPatrocinador} onChange={(e) => setFiltroEventoPatrocinador(e.target.value)} aria-label="Filtrar por evento">
        <option value="">Todos los eventos</option>
        <option value={FILTRO_SIN_EVENTO}>Sin eventos asignados</option>
        {opcionesEventos.map((evento) => <option key={evento.id} value={evento.id}>{evento.nombre}</option>)}
      </select>
      <select className="admin-select" value={filtroNivelPatrocinador} onChange={(e) => setFiltroNivelPatrocinador(e.target.value)} aria-label="Filtrar por nivel">
        <option value="">Todos los niveles</option>
        {NIVELES_PATROCINIO.map((nivel) => <option key={nivel.value} value={nivel.value}>{nivel.label}</option>)}
      </select>
      <select className="admin-select" value={filtroTipoPatrocinador} onChange={(e) => setFiltroTipoPatrocinador(e.target.value)} aria-label="Filtrar por tipo de aporte">
        <option value="">Todos los aportes</option>
        {TIPOS_APORTE.map((tipo) => <option key={tipo.value} value={tipo.value}>{tipo.label}</option>)}
      </select>
      <select className="admin-select" value={filtroEstadoPatrocinador} onChange={(e) => setFiltroEstadoPatrocinador(e.target.value)} aria-label="Filtrar por estado">
        <option value="">Todos los estados</option>
        <option value="activo">Activo</option>
        <option value="inactivo">Inactivo</option>
      </select>
      {hayFiltrosPatrocinador && (
        <button title="Quitar todos los filtros aplicados" type="button" className="secondary-btn filter-clear" onClick={limpiarFiltrosPatrocinador}>
          <X size={14} /> Limpiar filtros
        </button>
      )}
      <span className="filter-count">Mostrando {visiblesPatrocinadores.length} de {patrocinadores.length}</span>
    </>
  );
  const toolbar = seccion !== "patrocinadores" ? (
    <select className="admin-select" value={eventoId} onChange={(e) => setEventoId(e.target.value)} aria-label="Filtrar por evento">
      {seccion === "rutas" && <option value="__sin_asignar">Rutas sin asignar</option>}
      {seccion === "estaciones" && <option value="">Selecciona un evento</option>}
      {opcionesEventos.map((evento) => <option key={evento.id} value={evento.id}>{evento.nombre}</option>)}
    </select>
  ) : null;

  return (
    <>
      {errorCarga && <div className="admin-card" role="alert"><p>{errorCarga}</p></div>}
      {sinEventos ? (
        <section className="admin-card"><p>Crea primero un evento deportivo para administrar sus estaciones.</p></section>
      ) : seccion === "estaciones" && !eventoId ? (
        <section className="admin-card estacion-vacia">
          <span className="estacion-vacia-icono" aria-hidden="true"><MapPin size={28} /></span>
          <h2>Elige un evento</h2>
          <p>Las estaciones (hidratación, apoyo, meta…) se administran por evento. Selecciona uno para ver o crear las suyas.</p>
          <div className="estacion-vacia-lista">
            {opcionesEventos.map((evento) => (
              <button
                key={evento.id}
                type="button"
                className="estacion-vacia-evento"
                title={`Ver las estaciones de ${evento.nombre}`}
                onClick={() => setEventoId(String(evento.id))}
              >
                <span className="estacion-vacia-evento-texto">
                  <strong>{evento.nombre}</strong>
                  {evento.distancia && <small>{evento.distancia}</small>}
                </span>
                <ArrowRight size={18} aria-hidden="true" />
              </button>
            ))}
          </div>
        </section>
      ) : seccion === "patrocinadores" ? (
        <TableSection
          title={nombreSeccion}
          exportar={<ExportMenu ruta="deportivo/patrocinadores" archivo="skyed-deportivo-patrocinadores" params={{ q: search }} onMensaje={notify} />}
          action={puedeEditar ? "Nuevo patrocinador" : undefined}
          onAction={() => setModal({ tipo: "patrocinador" })}
          toolbar={toolbarPatrocinadores}
          pie={<Paginador actual={pagPatrocinadores.actual} ultima={pagPatrocinadores.ultima} total={pagPatrocinadores.total} onCambiar={setPagina} />}
        >
          <thead><tr><th>Logo</th><th>Patrocinador</th><th>Contacto</th><th>Eventos</th><th>Estado</th><th>Acciones</th></tr></thead>
          <tbody>
            {cargando ? <tr><td colSpan={7}>Cargando patrocinadores…</td></tr> : pagPatrocinadores.items.map((p) => (
              <tr key={p.id_p}>
                <td>{p.logo_p ? <img className="admin-thumb" src={p.logo_p} alt={`Logo de ${p.nombre_p}`} onError={(e) => { e.currentTarget.style.visibility = "hidden"; }} /> : "—"}</td>
                <td><strong>{p.nombre_p}</strong>{p.pagina_web_p && <small style={{ display: "block" }}>{p.pagina_web_p}</small>}</td>
                <td>{p.correo_p ?? "—"}<small style={{ display: "block" }}>{p.telefono_p ?? ""}</small></td>
                <td>
                  {p.eventos?.length ? (
                    <ul className="ptc-lista-eventos">
                      {p.eventos.map((e) => (
                        <li key={e.id_e} className="ptc-evento-fila">
                          <strong>{e.nombre_e}</strong>
                          {e.pivot?.nivel && <span className={`ptc-nivel ptc-nivel--${e.pivot.nivel}`}>{etiquetaNivel(e.pivot.nivel)}</span>}
                          {tiposDePivot(e.pivot?.tipos_aporte).map((tipo) => <span key={tipo} className="ptc-tipo">{etiquetaTipo(tipo)}</span>)}
                        </li>
                      ))}
                    </ul>
                  ) : "Sin asignar"}
                </td>
                <td><span className={`admin-badge ${p.estado_p ?? "activo"}`}>{humanizar(p.estado_p ?? "activo")}</span></td>
                <td><div className="row-actions">
                  {puedeEditar && <button type="button" className="table-action" title="Editar" onClick={() => setModal({ tipo: "patrocinador", item: p })}><Pencil size={15} /></button>}
                  {puedeEliminar && <button type="button" className="table-action danger" title="Eliminar" onClick={() => void eliminar({ tipo: "patrocinador", item: p })}><Trash2 size={15} /></button>}
                </div></td>
              </tr>
            ))}
            {!cargando && !visiblesPatrocinadores.length && <tr><td colSpan={7}>{patrocinadores.length ? "No hay patrocinadores que coincidan con la búsqueda o los filtros." : "No hay patrocinadores registrados."}</td></tr>}
          </tbody>
        </TableSection>
      ) : seccion === "rutas" ? (
        <TableSection
          title={nombreSeccion}
          exportar={<ExportMenu ruta="deportivo/rutas" archivo="skyed-deportivo-rutas" params={{ q: search, evento: eventoId || undefined }} onMensaje={notify} />}
          action={puedeEditar ? "Nueva ruta" : undefined}
          onAction={() => {
            if (rutaDelEvento) {
              notify(
                `“${rutaDelEvento.nombre_re}” ya está asignada a este evento. Para crear otra, edítala o elimínala primero.`,
                "error",
              );
              return;
            }
            setModal({ tipo: "ruta" });
          }}
          toolbar={toolbar}
          pie={<Paginador actual={pagRutas.actual} ultima={pagRutas.ultima} total={pagRutas.total} onCambiar={setPagina} />}
        >
          <thead><tr><th>Nombre</th><th>Distancia</th><th>Desnivel</th><th>GPX</th><th>Estado</th><th>Acciones</th></tr></thead>
          <tbody>
            {cargando ? <tr><td colSpan={6}>Cargando rutas…</td></tr> : pagRutas.items.map((r) => (
              <tr key={r.id_re}>
                <td><strong>{r.nombre_re}</strong>{r.descripcion_re && <small style={{ display: "block" }}>{r.descripcion_re}</small>}</td>
                <td>{r.distancia_re ?? "—"}</td>
                <td>{r.desnivel_re ?? "—"}</td>
                <td>{r.archivo_gpx_re ? (
                  <button
                    type="button"
                    className="table-action"
                    title="Ver ruta en el mapa"
                    onClick={() => setVerGpx({ gpx: r.archivo_gpx_re!, nombre: r.nombre_re })}
                  >
                    <MapIcon size={15} />
                  </button>
                ) : "—"}</td>
                <td><span className={`admin-badge ${r.estado_re ?? "activo"}`}>{humanizar(r.estado_re ?? "activo")}</span></td>
                <td><div className="row-actions">
                  {puedeEditar && <button type="button" className="table-action" title="Editar" onClick={() => setModal({ tipo: "ruta", item: r })}><Pencil size={15} /></button>}
                  {puedeEliminar && <button type="button" className="table-action danger" title="Eliminar" onClick={() => void eliminar({ tipo: "ruta", item: r })}><Trash2 size={15} /></button>}
                </div></td>
              </tr>
            ))}
            {!cargando && !visiblesRutas.length && <tr><td colSpan={6}>{rutas.length ? "No hay rutas que coincidan con la búsqueda." : "Este evento todavía no tiene rutas."}</td></tr>}
          </tbody>
        </TableSection>
      ) : (
        <TableSection
          title={nombreSeccion}
          exportar={<ExportMenu ruta="deportivo/estaciones" archivo="skyed-deportivo-estaciones" params={{ q: search, evento: eventoId || undefined }} onMensaje={notify} />}
          action={puedeEditar ? "Nueva estación" : undefined}
          onAction={() => setModal({ tipo: "estacion" })}
          toolbar={toolbar}
          pie={<Paginador actual={pagEstaciones.actual} ultima={pagEstaciones.ultima} total={pagEstaciones.total} onCambiar={setPagina} />}
        >
          <thead><tr><th>Nombre</th><th>Tipo</th><th>Kilómetro</th><th>Coordenadas</th><th>Descripción</th><th>Estado</th><th>Acciones</th></tr></thead>
          <tbody>
            {cargando ? <tr><td colSpan={7}>Cargando estaciones…</td></tr> : pagEstaciones.items.map((e) => (
              <tr key={e.id_est}>
                <td><strong>{e.nombre_est ?? "—"}</strong></td>
                <td>{humanizar(e.tipo_est)}</td>
                <td>{e.kilometro_est ?? "—"}</td>
                <td>{e.latitud_est != null && e.longitud_est != null ? `${e.latitud_est}, ${e.longitud_est}` : "—"}</td>
                <td>{e.descripcion_pest ?? "—"}</td>
                <td><span className={`admin-badge ${e.estado_est ?? "activa"}`}>{humanizar(e.estado_est ?? "activa")}</span></td>
                <td><div className="row-actions">
                  {puedeEditar && <button type="button" className="table-action" title="Editar" onClick={() => setModal({ tipo: "estacion", item: e })}><Pencil size={15} /></button>}
                  {puedeEliminar && <button type="button" className="table-action danger" title="Eliminar" onClick={() => void eliminar({ tipo: "estacion", item: e })}><Trash2 size={15} /></button>}
                </div></td>
              </tr>
            ))}
            {!cargando && !visiblesEstaciones.length && <tr><td colSpan={7}>{estaciones.length ? "No hay estaciones que coincidan con la búsqueda." : "Este evento todavía no tiene estaciones."}</td></tr>}
          </tbody>
        </TableSection>
      )}

      {modal?.tipo === "patrocinador" && (
        <PatrocinadorForm item={modal.item} eventos={eventos} onClose={() => setModal(null)} onSave={guardarPatrocinador} notify={notify} />
      )}
      {modal?.tipo === "ruta" && (
        <RutaForm item={modal.item} eventos={opcionesEventos} eventoInicialId={eventoId === "__sin_asignar" ? "" : eventoId} eventosConRuta={eventosConRuta} onClose={() => setModal(null)} onSave={guardarRuta} notify={notify} />
      )}
      {modal?.tipo === "estacion" && (
        <EstacionForm item={modal.item} eventos={opcionesEventos} eventoInicialId={eventoId} onClose={() => setModal(null)} onSave={guardarEstacion} notify={notify} />
      )}
      {verGpx && (
        <RutaMapaModal
          gpx={verGpx.gpx}
          nombre={verGpx.nombre}
          onClose={() => setVerGpx(null)}
          onError={(texto) => notify(texto, "error")}
        />
      )}
    </>
  );
}

function humanizar(value: string) {
  return value.replaceAll("_", " ").replace(/^./, (c) => c.toUpperCase());
}