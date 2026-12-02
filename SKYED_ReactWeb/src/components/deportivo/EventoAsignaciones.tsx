import { Plus, X } from "lucide-react";
import { apiFetch } from "../../services/api";
import {
  NIVELES_PATROCINIO,
  TIPOS_APORTE,
  TIPOS_ESTACION,
  TarjetasOpcion,
  tiposDePivot,
  type Patrocinador,
} from "./AdminCatalogos";

/** Lo que se elige en el formulario del evento para cada patrocinador. */
export type AsignacionPatrocinio = { id_p: number; nivel: string; tipos: string[]; detalle: string };

/** Estación escrita en el formulario del evento; se crea cuando el evento ya se guardó. */
export type EstacionPendiente = { clave: number; datos: Record<string, unknown> };

const etiquetaTipoEstacion = (valor: unknown) => TIPOS_ESTACION.find(([v]) => v === valor)?.[1] ?? String(valor ?? "");

/** Fila del campo "Estaciones": igual que Kit y Ruta, con su botón para crear y la lista de las anotadas. */
export function FilaEstacionesEvento({
  pendientes,
  onAgregar,
  onQuitar,
  hayEvento,
}: {
  pendientes: EstacionPendiente[];
  onAgregar: () => void;
  onQuitar: (clave: number) => void;
  /** true al editar un evento que ya existe. */
  hayEvento: boolean;
}) {
  const resumen = pendientes.length === 1 ? "1 estación por crear" : `${pendientes.length} estaciones por crear`;
  return (
    <>
      <div className="kit-fila">
        <input readOnly tabIndex={-1} value={pendientes.length ? resumen : ""} placeholder="Sin estaciones añadidas" aria-label="Estaciones anotadas para este evento" />
        <button title="Anota una estación; se crea al guardar el evento" type="button" className="crear-kit-btn" onClick={onAgregar}>
          <Plus size={15} /> Añadir estación
        </button>
      </div>
      <small className="field-hint">
        Hidratación, apoyo, meta… Se crean al guardar el evento.
        {hayEvento ? " Las que ya tiene se ven en Logística → Estaciones." : ""}
      </small>
      {pendientes.length > 0 && (
        <ul className="ptc-asignaciones">
          {pendientes.map(({ clave, datos }) => (
            <li key={clave} className="ptc-asignacion">
              <div className="ptc-asignacion-cab">
                <strong>{String(datos.nombre_est ?? "Estación")}</strong>
                <button type="button" className="ptc-quitar" aria-label={`Quitar la estación ${String(datos.nombre_est ?? "")}`} onClick={() => onQuitar(clave)}>
                  <X size={14} />
                </button>
              </div>
              <small className="field-hint">
                {etiquetaTipoEstacion(datos.tipo_est)}
                {datos.kilometro_est != null ? ` · km ${String(datos.kilometro_est)}` : ""}
              </small>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}

/** Fila del campo "Patrocinadores": se elige uno de la lista o se crea uno nuevo. */
export function FilaPatrocinadoresEvento({
  catalogo,
  cargando,
  error,
  asignaciones,
  onAlternar,
  onCrear,
}: {
  catalogo: Patrocinador[];
  cargando: boolean;
  error: boolean;
  asignaciones: AsignacionPatrocinio[];
  onAlternar: (id_p: number) => void;
  onCrear: () => void;
}) {
  // Solo los activos que todavía no se han añadido a este evento.
  const disponibles = catalogo.filter((p) => (p.estado_p ?? "activo") === "activo" && !asignaciones.some((a) => a.id_p === p.id_p));
  return (
    <>
      <div className="kit-fila">
        <select
          value=""
          disabled={cargando}
          onChange={(e) => { if (e.target.value) onAlternar(Number(e.target.value)); }}
          aria-label="Añadir un patrocinador al evento"
        >
          <option value="">{cargando ? "Cargando patrocinadores…" : "Selecciona un patrocinador"}</option>
          {disponibles.map((p) => <option key={p.id_p} value={p.id_p}>{p.nombre_p}</option>)}
        </select>
        <button title="Crear un patrocinador nuevo para este evento sin salir de aquí" type="button" className="crear-kit-btn" onClick={onCrear}>
          <Plus size={15} /> Crear patrocinador
        </button>
      </div>
      <small className="field-hint">
        {error
          ? "No se pudieron cargar los patrocinadores. Puedes crear uno nuevo."
          : !cargando && !catalogo.length
            ? "Todavía no hay patrocinadores. Crea el primero."
            : "Al añadir uno, elige abajo su nivel y su aporte en este evento."}
      </small>
    </>
  );
}

/** Tarjetas de los patrocinadores añadidos: nivel, tipo de aporte y detalle de cada uno. */
export function AsignacionesPatrocinioEvento({
  catalogo,
  asignaciones,
  onAlternar,
  onCambiar,
}: {
  catalogo: Patrocinador[];
  asignaciones: AsignacionPatrocinio[];
  onAlternar: (id_p: number) => void;
  onCambiar: (id_p: number, cambios: Partial<AsignacionPatrocinio>) => void;
}) {
  if (!asignaciones.length) return null;
  const nombre = (id: number) => catalogo.find((p) => p.id_p === id)?.nombre_p ?? `Patrocinador ${id}`;
  return (
    <div className="admin-field ptc-campo">
      <span>Patrocinadores del evento</span>
      <ul className="ptc-asignaciones">
        {asignaciones.map((a) => (
          <li key={a.id_p} className="ptc-asignacion" data-validacion={`evpat-${a.id_p}`}>
            <div className="ptc-asignacion-cab">
              <strong>{nombre(a.id_p)}</strong>
              <button type="button" className="ptc-quitar" aria-label={`Quitar a ${nombre(a.id_p)}`} onClick={() => onAlternar(a.id_p)}>
                <X size={14} />
              </button>
            </div>
            <span className="ptc-sublabel">Nivel *</span>
            <TarjetasOpcion
              compacta
              opciones={NIVELES_PATROCINIO}
              seleccion={a.nivel ? [a.nivel] : []}
              etiqueta={`Nivel de ${nombre(a.id_p)}`}
              onElegir={(valor) => onCambiar(a.id_p, { nivel: valor })}
            />
            <span className="ptc-sublabel">Tipo de aporte * (puedes marcar más de uno)</span>
            <TarjetasOpcion
              compacta
              multiple
              opciones={TIPOS_APORTE}
              seleccion={a.tipos}
              etiqueta={`Tipo de aporte de ${nombre(a.id_p)}`}
              onElegir={(valor) => onCambiar(a.id_p, {
                tipos: a.tipos.includes(valor) ? a.tipos.filter((t) => t !== valor) : [...a.tipos, valor],
              })}
            />
            <input
              maxLength={255}
              value={a.detalle}
              placeholder="Qué aporta en este evento (opcional)"
              aria-label={`Detalle del aporte de ${nombre(a.id_p)}`}
              onChange={(e) => onCambiar(a.id_p, { detalle: e.target.value })}
            />
          </li>
        ))}
      </ul>
    </div>
  );
}

/**
 * Crea las estaciones anotadas en el evento ya guardado.
 * Devuelve las que no se pudieron crear (con el motivo) para que sigan en el formulario.
 */
export async function crearEstacionesPendientes(
  eventoId: number,
  pendientes: EstacionPendiente[],
): Promise<{ creadas: number[]; errores: string[] }> {
  const creadas: number[] = [];
  const errores: string[] = [];
  for (const { clave, datos } of pendientes) {
    const { id_e: _sinEvento, ...payload } = datos;
    try {
      await apiFetch(`/eventos/${eventoId}/estaciones`, { method: "POST", body: JSON.stringify(payload) });
      creadas.push(clave);
    } catch (error) {
      errores.push(`Estación "${String(datos.nombre_est ?? "")}": ${error instanceof Error ? error.message : "no se pudo crear."}`);
    }
  }
  return { creadas, errores };
}

/**
 * Deja a cada patrocinador tocado con este evento asignado (o sin él, si se quitó).
 * Se hace con la misma petición con la que se edita un patrocinador, conservando
 * sus otros eventos tal como están.
 */
export async function sincronizarPatrocinios(
  eventoId: number,
  catalogo: Patrocinador[],
  asignaciones: AsignacionPatrocinio[],
  idsOriginales: number[],
): Promise<string[]> {
  const errores: string[] = [];
  const ids = Array.from(new Set([...asignaciones.map((a) => a.id_p), ...idsOriginales]));
  for (const id of ids) {
    const patrocinador = catalogo.find((p) => p.id_p === id);
    if (!patrocinador) {
      errores.push(`No se encontró el patrocinador ${id}.`);
      continue;
    }
    const asignacion = asignaciones.find((a) => a.id_p === id);
    const otros = (patrocinador.eventos ?? [])
      .filter((e) => e.id_e !== eventoId)
      .map((e) => ({
        evento_id_e: e.id_e,
        nivel: e.pivot?.nivel ?? null,
        tipos_aporte: tiposDePivot(e.pivot?.tipos_aporte),
        detalle: e.pivot?.detalle ?? null,
      }));
    const eventos = asignacion
      ? [...otros, {
        evento_id_e: eventoId,
        nivel: asignacion.nivel,
        tipos_aporte: TIPOS_APORTE.map((t) => t.value).filter((valor) => asignacion.tipos.includes(valor)),
        detalle: asignacion.detalle.trim() || null,
      }]
      : otros;
    try {
      await apiFetch(`/patrocinadores/${id}`, {
        method: "PUT",
        body: JSON.stringify({
          nombre_p: patrocinador.nombre_p,
          logo_p: patrocinador.logo_p ?? null,
          telefono_p: patrocinador.telefono_p ?? null,
          correo_p: patrocinador.correo_p ?? null,
          pagina_web_p: patrocinador.pagina_web_p ?? null,
          estado_p: patrocinador.estado_p ?? "activo",
          eventos,
        }),
      });
    } catch (error) {
      errores.push(`${patrocinador.nombre_p}: ${error instanceof Error ? error.message : "no se pudo asignar."}`);
    }
  }
  return errores;
}