import { etiquetaNivel, etiquetaTipo } from "./AdminCatalogos";
import "../../styles/deportivo/PatrocinadoresEvento.css";

/** Patrocinador tal como lo devuelve GET /eventos dentro de cada evento (PatrocinadorResource). */
export type PatrocinadorDeEvento = {
  id: number;
  nombre: string;
  logo?: string | null;
  estado?: string | null;
  detalle?: string | null;
  nivel?: string | null;
  tipos_aporte?: string[] | null;
};

const ORDEN_NIVEL = ["oro", "plata", "bronce", "aliado"];

/** Oro primero y los que no tienen nivel al final; a igual nivel, por nombre. */
function ordenar(lista: PatrocinadorDeEvento[]) {
  const peso = (p: PatrocinadorDeEvento) => {
    const i = ORDEN_NIVEL.indexOf(p.nivel ?? "");
    return i === -1 ? ORDEN_NIVEL.length : i;
  };
  return [...lista].sort((a, b) => peso(a) - peso(b) || a.nombre.localeCompare(b.nombre, "es"));
}

function Logo({ p }: { p: PatrocinadorDeEvento }) {
  return p.logo ? (
    <img
      className="pev-logo"
      src={p.logo}
      alt={`Logo de ${p.nombre}`}
      onError={(e) => { e.currentTarget.style.visibility = "hidden"; }}
    />
  ) : (
    <span className="pev-logo pev-logo--vacio" aria-hidden="true">{p.nombre.charAt(0).toUpperCase()}</span>
  );
}

const MAX_LOGOS = 4;

/** Celda de la tabla de eventos: logos apilados, o "Sin patrocinadores". */
export function PatrocinadoresCelda({ patrocinadores }: { patrocinadores?: PatrocinadorDeEvento[] }) {
  const lista = ordenar(patrocinadores ?? []);
  if (!lista.length) {
    return <td><span className="pev-vacio">Sin patrocinadores</span></td>;
  }
  const visibles = lista.slice(0, MAX_LOGOS);
  const resto = lista.length - visibles.length;
  const resumen = lista.map((p) => `${p.nombre}${p.nivel ? ` (${etiquetaNivel(p.nivel)})` : ""}`).join(", ");
  return (
    <td>
      <div className="pev-pila" title={resumen}>
        {visibles.map((p) => <Logo key={p.id} p={p} />)}
        {resto > 0 && <span className="pev-logo pev-logo--mas">+{resto}</span>}
      </div>
      <small className="pev-conteo">{lista.length === 1 ? "1 patrocinador" : `${lista.length} patrocinadores`}</small>
    </td>
  );
}

/** Detalle del evento: cada patrocinador con su nivel, sus tipos de aporte y su detalle. Solo lectura. */
export function ListaPatrocinadoresEvento({ patrocinadores }: { patrocinadores?: PatrocinadorDeEvento[] }) {
  const lista = ordenar(patrocinadores ?? []);
  if (!lista.length) {
    return <p className="pev-vacio">Este evento todavía no tiene patrocinadores. Se asignan desde Patrocinadores → editar.</p>;
  }
  return (
    <ul className="pev-lista">
      {lista.map((p) => (
        <li key={p.id} className="pev-item">
          <Logo p={p} />
          <div className="pev-info">
            <strong>
              {p.nombre}
              {p.estado === "inactivo" && <small className="pev-inactivo"> · inactivo</small>}
            </strong>
            <div className="pev-etiquetas">
              {p.nivel && <span className={`ptc-nivel ptc-nivel--${p.nivel}`}>{etiquetaNivel(p.nivel)}</span>}
              {(p.tipos_aporte ?? []).map((t) => <span key={t} className="ptc-tipo">{etiquetaTipo(t)}</span>)}
            </div>
            {p.detalle && <small className="pev-detalle">{p.detalle}</small>}
          </div>
        </li>
      ))}
    </ul>
  );
}