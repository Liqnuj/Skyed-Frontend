import { useCallback, useEffect, useState } from "react";
import { AlertTriangle, DatabaseBackup, Download, Info, Loader2, Lock, RotateCcw, ShieldCheck, Trash2 } from "lucide-react";
import { apiConfig, apiFetch, fetchSeguro, getToken, SESION_INVALIDA } from "../../services/api";
import type { OpcionesConfirmacion } from "./ConfirmDialog";
import { CargandoPanel } from "./AdminMotion";
import "../../styles/shared/copiasSeguridad.css";
import type { Avisar } from "./Avisos";

/**
 * Sección "Copias de seguridad" de los paneles de administración.
 *
 * Las copias son GENERALES: siempre guardan todos los datos de SKYED (Deportivo,
 * Social y el sistema). Cualquier administrador las crea y descarga; solo el
 * super administrador puede restaurarlas o eliminarlas, porque al restaurar
 * TODOS los datos actuales se borran y se reemplazan por los de la copia.
 */

interface Conjunto {
  clave: string;
  nombre: string;
  descripcion: string;
  registros: number;
}

interface Grupo {
  clave: string;
  nombre: string;
  conjuntos: Conjunto[];
}

interface Copia {
  id: number;
  fecha: string;
  alcance: string;
  restaurable: boolean;
  conjuntos: string[];
  tamano: number;
  registros: number;
  origen: "manual" | "automatica" | "previa_restauracion";
  autor: string;
  archivo: string | null;
  disponible: boolean;
}

interface Props {
  /** Panel donde se muestra (para el color de la animación de carga). */
  modulo: "social" | "deportivo";
  notify: Avisar;
  confirmar: (opciones: OpcionesConfirmacion) => Promise<boolean>;
}

const ORIGENES: Record<Copia["origen"], string | null> = {
  manual: null,
  automatica: "Automática",
  previa_restauracion: "Antes de restaurar",
};

const formatoFecha = (iso: string) =>
  new Date(iso).toLocaleString("es-CO", { dateStyle: "medium", timeStyle: "short" });

function formatoTamano(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

const conteo = (n: number) => n.toLocaleString("es-CO");

/** La descarga necesita el token, por eso no puede ser un enlace normal. */
async function descargarArchivo(copia: Copia) {
  const token = getToken();
  const res = await fetchSeguro(`${apiConfig.baseURL}/copias-seguridad/${copia.id}/descargar`, {
    headers: { Accept: "application/json", ...(token ? { Authorization: `Bearer ${token}` } : {}) },
  });

  if (res.status === 401 && token) window.dispatchEvent(new Event(SESION_INVALIDA));
  if (!res.ok) {
    const error = await res.json().catch(() => null);
    throw new Error(error?.message ?? "No se pudo descargar la copia.");
  }

  const url = URL.createObjectURL(await res.blob());
  const enlace = document.createElement("a");
  enlace.href = url;
  enlace.download = copia.archivo ?? "copia-seguridad-skyed.zip";
  document.body.appendChild(enlace);
  enlace.click();
  enlace.remove();
  URL.revokeObjectURL(url);
}

export default function CopiasSeguridad({ modulo, notify, confirmar }: Props) {
  const [grupos, setGrupos] = useState<Grupo[]>([]);
  const [copias, setCopias] = useState<Copia[]>([]);
  const [puedeRestaurar, setPuedeRestaurar] = useState(false);
  const [cargando, setCargando] = useState(true);
  const [errorCarga, setErrorCarga] = useState<string | null>(null);
  const [creando, setCreando] = useState(false);
  // Copia con una acción en curso: se bloquean sus botones para no repetirla.
  const [ocupada, setOcupada] = useState<number | null>(null);

  const cargar = useCallback(async () => {
    try {
      const data = await apiFetch("/copias-seguridad");
      setGrupos(data.grupos);
      setCopias(data.copias);
      setPuedeRestaurar(Boolean(data.puede_restaurar));
      setErrorCarga(null);
    } catch (err) {
      setErrorCarga(err instanceof Error ? err.message : "No se pudieron cargar las copias.");
    } finally {
      setCargando(false);
    }
  }, []);

  useEffect(() => { void cargar(); }, [cargar]);

  const totalRegistros = grupos.flatMap((g) => g.conjuntos).reduce((suma, c) => suma + c.registros, 0);

  const crear = async () => {
    setCreando(true);
    try {
      const data = await apiFetch("/copias-seguridad", { method: "POST" });
      await descargarArchivo(data.copia);
      notify("Copia general creada y descargada");
    } catch (err) {
      notify(err instanceof Error ? err.message : "No se pudo crear la copia.", "error");
    } finally {
      setCreando(false);
      await cargar();
    }
  };

  const descargar = async (copia: Copia) => {
    setOcupada(copia.id);
    try {
      await descargarArchivo(copia);
    } catch (err) {
      notify(err instanceof Error ? err.message : "No se pudo descargar la copia.", "error");
    } finally {
      setOcupada(null);
    }
  };

  const restaurar = async (copia: Copia) => {
    const ok = await confirmar({
      titulo: "Restaurar toda la plataforma",
      mensaje: `Se BORRARÁN todos los datos actuales de SKYED (Deportivo, Social y usuarios) y se reemplazarán por los de esta copia del ${formatoFecha(copia.fecha)}. `
        + "Todo lo que se creó o cambió después de esa fecha se perderá. "
        + "Antes se guardará automáticamente una copia del estado actual, por si necesitas volver.",
      confirmar: "Borrar y restaurar",
      tipo: "peligro",
      palabra: "RESTAURAR",
    });
    if (!ok) return;

    setOcupada(copia.id);
    try {
      const data = await apiFetch(`/copias-seguridad/${copia.id}/restaurar`, {
        method: "POST",
        body: JSON.stringify({ confirmacion: "RESTAURAR" }),
      });
      notify(data.message);
      // Todos los datos cambiaron: se recarga el panel para no mostrar información vieja.
      window.setTimeout(() => window.location.reload(), 1800);
    } catch (err) {
      notify(err instanceof Error ? err.message : "No se pudo restaurar la copia.", "error");
      setOcupada(null);
      await cargar();
    }
  };

  const eliminar = async (copia: Copia) => {
    const ok = await confirmar({
      titulo: "Eliminar esta copia",
      mensaje: `La copia del ${formatoFecha(copia.fecha)} se borrará del servidor y no se podrá recuperar.`,
      confirmar: "Eliminar",
      tipo: "peligro",
    });
    if (!ok) return;

    setOcupada(copia.id);
    try {
      await apiFetch(`/copias-seguridad/${copia.id}`, { method: "DELETE" });
      notify("Copia eliminada");
      await cargar();
    } catch (err) {
      notify(err instanceof Error ? err.message : "No se pudo eliminar la copia.", "error");
    } finally {
      setOcupada(null);
    }
  };

  if (cargando) return <CargandoPanel modulo={modulo} texto="Cargando copias de seguridad…" />;

  if (errorCarga) {
    return (
      <div className="cs-panel cs-vacio" role="alert">
        <p>{errorCarga}</p>
        <button title="Volver a intentar" type="button" className="cs-btn" onClick={() => { setCargando(true); void cargar(); }}>
          Reintentar
        </button>
      </div>
    );
  }

  return (
    <div className="cs">
      {/* Una sola tarjeta: la copia siempre es de TODO, no hay nada que elegir. */}
      <section className="cs-panel cs-hero" aria-labelledby="cs-nueva">
        <div className="cs-hero-icono" aria-hidden="true">
          <ShieldCheck size={30} />
        </div>
        <div className="cs-hero-cuerpo">
          <h2 id="cs-nueva">Copia de seguridad general</h2>
          <p>
            Guarda <strong>toda la plataforma</strong> en un solo archivo: Deportivo, Social, usuarios y configuración.
            Queda guardada en el servidor y se descarga en tu equipo.
          </p>
          <ul className="cs-resumen" aria-label="Lo que incluye la copia">
            {grupos.map((grupo) => (
              <li key={grupo.clave} title={grupo.conjuntos.map((c) => c.nombre).join(", ")}>
                <span>{grupo.nombre.replace("Skyed ", "")}</span>
                <strong>{conteo(grupo.conjuntos.reduce((s, c) => s + c.registros, 0))}</strong>
                <small>registros</small>
              </li>
            ))}
            <li className="cs-resumen-total">
              <span>Total</span>
              <strong>{conteo(totalRegistros)}</strong>
              <small>registros</small>
            </li>
          </ul>
          <div className="cs-hero-accion">
            <button
              title="Crear la copia general y descargarla"
              type="button"
              className="cs-btn cs-btn-principal cs-btn-grande"
              disabled={creando}
              onClick={() => void crear()}
            >
              {creando ? <Loader2 size={18} className="cs-girando" /> : <DatabaseBackup size={18} />}
              {creando ? "Creando copia…" : "Crear y descargar copia"}
            </button>
            <p className="cs-nota">
              <Info size={15} aria-hidden="true" />
              Incluye datos personales y contraseñas cifradas (nadie puede leerlas): guárdala en un lugar seguro.
              No incluye imágenes ni comprobantes subidos.
            </p>
          </div>
        </div>
      </section>

      <section className="cs-panel" aria-labelledby="cs-guardadas">
        <header className="cs-cabecera">
          <div>
            <h2 id="cs-guardadas">Copias guardadas</h2>
            <p>
              {puedeRestaurar
                ? "Puedes descargarlas o restaurarlas. Restaurar reemplaza TODOS los datos actuales por los de la copia."
                : "Puedes volver a descargarlas."}
            </p>
          </div>
        </header>

        {!puedeRestaurar && (
          <p className="cs-aviso-permiso">
            <Lock size={15} aria-hidden="true" />
            Solo el super administrador puede restaurar o eliminar copias, porque cambian los datos de los dos módulos.
          </p>
        )}
        {puedeRestaurar && (
          <p className="cs-aviso-permiso cs-aviso-peligro">
            <AlertTriangle size={15} aria-hidden="true" />
            Al restaurar, lo que se haya creado después de la fecha de la copia se elimina. Antes se guarda una copia automática del estado actual.
          </p>
        )}

        {copias.length === 0 ? (
          <p className="cs-vacio">Aún no hay copias. Crea la primera arriba.</p>
        ) : (
          <div className="cs-tabla" role="table" aria-label="Copias guardadas">
            <div className="cs-fila cs-fila-titulos" role="row">
              <span role="columnheader">Fecha</span>
              <span role="columnheader">Contenido</span>
              <span role="columnheader">Creada por</span>
              <span role="columnheader">Tamaño</span>
              <span role="columnheader"><span className="cs-oculto">Acciones</span></span>
            </div>
            {copias.map((copia) => {
              const origen = ORIGENES[copia.origen];
              const bloqueada = ocupada === copia.id;
              return (
                <div className="cs-fila" role="row" key={copia.id}>
                  <span role="cell" className="cs-fecha">
                    {formatoFecha(copia.fecha)}
                    {origen && <small className="cs-origen">{origen}</small>}
                  </span>
                  <span role="cell" className="cs-contenido">
                    {copia.restaurable
                      ? <strong>Todos los datos (copia general)</strong>
                      : <>{copia.conjuntos.join(", ")} <small>Copia por módulo (formato anterior): solo se puede descargar</small></>}
                    <small>{conteo(copia.registros)} registros</small>
                  </span>
                  <span role="cell" className="cs-dato" data-etiqueta="Creada por">{copia.autor}</span>
                  <span role="cell" className="cs-dato" data-etiqueta="Tamaño">{formatoTamano(copia.tamano)}</span>
                  <span role="cell" className="cs-acciones">
                    {copia.disponible ? (
                      <>
                        <button title="Descargar esta copia" type="button" className="cs-btn" disabled={bloqueada} onClick={() => void descargar(copia)}>
                          {bloqueada ? <Loader2 size={15} className="cs-girando" /> : <Download size={15} />}
                          Descargar
                        </button>
                        {puedeRestaurar && copia.restaurable && (
                          <button title="Borrar los datos actuales y restaurar esta copia" type="button" className="cs-btn" disabled={bloqueada} onClick={() => void restaurar(copia)}>
                            <RotateCcw size={15} />
                            Restaurar
                          </button>
                        )}
                      </>
                    ) : (
                      <small className="cs-perdida">El archivo ya no está en el servidor</small>
                    )}
                    {puedeRestaurar && (
                      <button
                        title="Eliminar esta copia"
                        aria-label="Eliminar esta copia"
                        type="button"
                        className="cs-btn cs-btn-peligro"
                        disabled={bloqueada}
                        onClick={() => void eliminar(copia)}
                      >
                        <Trash2 size={15} />
                      </button>
                    )}
                  </span>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
