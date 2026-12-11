import { Link } from 'react-router-dom';
import '../../styles/shared/cintaFotos.css';

/**
 * Cinta de fotos en movimiento (reemplaza la barra de "cifras" del inicio).
 *
 * Las fotos avanzan solas de lado a lado en un ciclo continuo; al pasar el
 * mouse o enfocar con el teclado la cinta se detiene. Con "reducir
 * movimiento" activado en el sistema se convierte en una fila que se
 * desliza con el dedo o la rueda, sin animación.
 */

export interface FotoCinta {
  src: string;
  titulo: string;
  detalle: string;
}

interface Props {
  variante: 'social' | 'deportivo';
  etiqueta: string;
  titulo: string;
  descripcion: string;
  filas: FotoCinta[][];
  /** Botón opcional debajo de la cinta. */
  enlace?: { texto: string; to: string };
}

export default function CintaFotos({ variante, etiqueta, titulo, descripcion, filas, enlace }: Props) {
  return (
    <div className={`cinta cinta--${variante}`} role="region" aria-label={titulo}>
      <div className="cinta-cabecera">
        <span className="cinta-etiqueta">{etiqueta}</span>
        <h2 className="cinta-titulo">{titulo}</h2>
        <p className="cinta-texto">{descripcion}</p>
      </div>

      {filas.map((fotos, i) => (
        <div key={i} className={`cinta-fila${i % 2 ? ' cinta-fila--inversa' : ''}`}>
          <div className="cinta-pista" style={{ ['--cinta-duracion' as string]: `${Math.max(28, fotos.length * 7)}s` }}>
            {/* La lista va dos veces para que el ciclo no tenga salto; la copia
                se oculta a lectores de pantalla y al teclado. */}
            {[0, 1].map((copia) => (
              <ul key={copia} className="cinta-grupo" aria-hidden={copia === 1 || undefined}>
                {fotos.map((f) => (
                  <li key={f.src + copia} className="cinta-foto">
                    <img src={f.src} alt={copia === 0 ? f.titulo : ''} loading="lazy" decoding="async" />
                    <div className="cinta-pie">
                      <strong>{f.titulo}</strong>
                      <span>{f.detalle}</span>
                    </div>
                  </li>
                ))}
              </ul>
            ))}
          </div>
        </div>
      ))}

      {enlace && (
        <div className="cinta-accion">
          <Link to={enlace.to} className="cinta-boton" title={enlace.texto}>
            {enlace.texto} <span aria-hidden="true">→</span>
          </Link>
        </div>
      )}
    </div>
  );
}
