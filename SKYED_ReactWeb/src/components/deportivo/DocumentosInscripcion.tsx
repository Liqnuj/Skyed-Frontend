import { useState } from "react";
import { apiDownload } from "../../services/api";
import "../../styles/deportivo/documentosInscripcion.css";

interface Props {
  /** id de la inscripción (el mismo que devuelve /inscripciones). */
  id: number;
  estado: string;
  /** true si la inscripción ya tiene un resultado oficial publicado. */
  conResultadoOficial: boolean;
}

type Documento = "comprobante" | "constancia";

/** Botones para descargar el comprobante de inscripción y la constancia de resultado (PDF). */
export default function DocumentosInscripcion({ id, estado, conResultadoOficial }: Props) {
  const [cargando, setCargando] = useState<Documento | null>(null);
  const [error, setError] = useState("");

  const numero = `INS-${String(id).padStart(6, "0")}`;

  async function descargar(tipo: Documento) {
    setError("");
    setCargando(tipo);
    try {
      const blob = await apiDownload(`/inscripciones/${id}/${tipo}`);
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `${tipo}-${numero}.pdf`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1500);
    } catch (e) {
      setError(e instanceof Error ? e.message : "No se pudo generar el documento.");
    } finally {
      setCargando(null);
    }
  }

  const hayComprobante = estado !== "cancelada";
  if (!hayComprobante && !conResultadoOficial) return null;

  return (
    <div className="doc-insc">
      <p className="doc-insc__titulo">
        <i className="ti ti-file-download" aria-hidden="true" /> Documentos
      </p>
      <div className="doc-insc__botones">
        {hayComprobante && (
          <button
            type="button"
            className="doc-insc__btn"
            title="Descargar el comprobante de tu inscripción en PDF"
            disabled={cargando !== null}
            onClick={() => descargar("comprobante")}
          >
            <i className={`ti ${cargando === "comprobante" ? "ti-loader-2 doc-insc__giro" : "ti-receipt"}`} aria-hidden="true" />
            {cargando === "comprobante" ? "Generando…" : "Comprobante de inscripción"}
          </button>
        )}
        {conResultadoOficial && (
          <button
            type="button"
            className="doc-insc__btn doc-insc__btn--alt"
            title="Descargar la constancia de tu resultado en PDF"
            disabled={cargando !== null}
            onClick={() => descargar("constancia")}
          >
            <i className={`ti ${cargando === "constancia" ? "ti-loader-2 doc-insc__giro" : "ti-trophy"}`} aria-hidden="true" />
            {cargando === "constancia" ? "Generando…" : "Constancia de resultado"}
          </button>
        )}
      </div>
      {error && <p className="doc-insc__error" role="alert">{error}</p>}
    </div>
  );
}
