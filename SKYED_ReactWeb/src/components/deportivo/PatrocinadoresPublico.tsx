import '../../styles/deportivo/patrocinadoresPublico.css';

/** Patrocinador de un evento tal como llega a la parte pública (sin datos de contacto). */
export type PatrocinadorPublico = {
  id: number;
  nombre: string;
  logo?: string | null;
  pagina_web?: string | null;
  estado?: string | null;
  nivel?: string | null;
  tipos_aporte?: string[] | null;
  detalle?: string | null;
};

/** El evento del servicio, más los patrocinadores que ahora trae. */
export type ConPatrocinadores = { patrocinadores?: PatrocinadorPublico[] };

const NIVELES = [
  { value: 'oro', titulo: 'Patrocinador Oro' },
  { value: 'plata', titulo: 'Patrocinador Plata' },
  { value: 'bronce', titulo: 'Patrocinador Bronce' },
  { value: 'aliado', titulo: 'Aliados' },
];

const TIPOS: Record<string, string> = {
  economico: 'Económico',
  especie: 'En especie',
  logistico: 'Logístico',
};

/** Solo los activos; los que no tienen nivel se muestran como aliados. */
function visibles(lista?: PatrocinadorPublico[]) {
  return (lista ?? [])
    .filter((p) => (p.estado ?? 'activo') === 'activo')
    .map((p) => ({ ...p, nivel: NIVELES.some((n) => n.value === p.nivel) ? (p.nivel as string) : 'aliado' }));
}

/** Solo se enlazan páginas http o https. */
function enlaceSeguro(url?: string | null) {
  if (!url) return null;
  try {
    const u = new URL(/^https?:\/\//i.test(url) ? url : `https://${url}`);
    return u.protocol === 'http:' || u.protocol === 'https:' ? u.href : null;
  } catch {
    return null;
  }
}

function Logo({ p }: { p: PatrocinadorPublico }) {
  return p.logo ? (
    <img className="psp-logo" src={p.logo} alt={`Logo de ${p.nombre}`} loading="lazy" onError={(e) => { e.currentTarget.style.visibility = 'hidden'; }} />
  ) : (
    <span className="psp-logo psp-logo--inicial" aria-hidden="true">{p.nombre.charAt(0).toUpperCase()}</span>
  );
}

/** Sección "Con el apoyo de" del detalle del evento, agrupada por nivel. */
export function PatrocinadoresPublico({ patrocinadores }: ConPatrocinadores) {
  const lista = visibles(patrocinadores);
  if (!lista.length) return null;

  return (
    <section className="section psp" aria-labelledby="psp-titulo">
      <div className="container">
        <span className="eyebrow">CON EL APOYO DE</span>
        <h2 id="psp-titulo">Quienes hacen posible este evento</h2>
        {NIVELES.map((nivel) => {
          const grupo = lista.filter((p) => p.nivel === nivel.value).sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'));
          if (!grupo.length) return null;
          return (
            <div key={nivel.value} className={`psp-grupo psp-grupo--${nivel.value}`}>
              <h3 className="psp-nivel">{nivel.titulo}</h3>
              <ul className="psp-lista">
                {grupo.map((p) => {
                  const enlace = enlaceSeguro(p.pagina_web);
                  const contenido = (
                    <>
                      <Logo p={p} />
                      <strong className="psp-nombre">{p.nombre}</strong>
                      {!!p.tipos_aporte?.length && (
                        <small className="psp-aporte">{p.tipos_aporte.map((t) => TIPOS[t] ?? t).join(' · ')}</small>
                      )}
                      {p.detalle && <small className="psp-detalle">{p.detalle}</small>}
                    </>
                  );
                  return (
                    <li key={p.id} className="psp-item">
                      {enlace ? (
                        <a className="psp-tarjeta" href={enlace} target="_blank" rel="noopener noreferrer sponsored" title={`Visitar la página de ${p.nombre}`}>
                          {contenido}
                        </a>
                      ) : (
                        <div className="psp-tarjeta">{contenido}</div>
                      )}
                    </li>
                  );
                })}
              </ul>
            </div>
          );
        })}
      </div>
    </section>
  );
}

const MAX_MINI = 4;

/** Fila pequeña para la tarjeta del evento en la lista: unos pocos logos, los de mayor nivel primero. */
export function PatrocinadoresMini({ patrocinadores }: ConPatrocinadores) {
  const orden = NIVELES.map((n) => n.value);
  const lista = visibles(patrocinadores).sort((a, b) => orden.indexOf(a.nivel as string) - orden.indexOf(b.nivel as string));
  if (!lista.length) return null;
  const mostrados = lista.slice(0, MAX_MINI);
  const resto = lista.length - mostrados.length;
  return (
    <div className="psp-mini" aria-label={`Con el apoyo de ${lista.map((p) => p.nombre).join(', ')}`}>
      <small>Con el apoyo de</small>
      <div className="psp-mini-logos">
        {mostrados.map((p) => <Logo key={p.id} p={p} />)}
        {resto > 0 && <span className="psp-mas">+{resto}</span>}
      </div>
    </div>
  );
}