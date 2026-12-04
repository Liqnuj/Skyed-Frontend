import { useState } from 'react';
import { ArrowRight, BookOpen, ChevronDown, Compass, ListChecks, MousePointerClick } from 'lucide-react';
import { GUIAS, type ModuloGuia } from '../../data/guiaAdmin';
import '../../styles/shared/guiaAdmin.css';

/**
 * "Guía del panel" de los administradores (Deportivo y Social): qué se puede
 * hacer en cada sección, un recorrido con capturas reales del panel donde cada
 * número señala un botón, y el paso a paso de las tareas más comunes.
 */
type Pestana = 'recorrido' | 'secciones' | 'tareas';

export default function GuiaAdmin({ modulo, onIr }: {
  modulo: ModuloGuia;
  /** Lleva a una sección del panel (mismo nombre que en el menú lateral). */
  onIr: (seccion: string) => void;
}) {
  const guia = GUIAS[modulo];
  const [pestana, setPestana] = useState<Pestana>('recorrido');
  const [capturaId, setCapturaId] = useState(guia.capturas[0].id);
  const [activo, setActivo] = useState<number | null>(null);
  const [abierta, setAbierta] = useState<number | null>(0);

  const captura = guia.capturas.find((c) => c.id === capturaId) ?? guia.capturas[0];

  const pestanas: Array<{ id: Pestana; texto: string; icono: typeof Compass }> = [
    { id: 'recorrido', texto: 'Recorrido visual', icono: Compass },
    { id: 'secciones', texto: '¿Qué puedo hacer?', icono: BookOpen },
    { id: 'tareas', texto: 'Paso a paso', icono: ListChecks },
  ];

  return (
    <div className="gad">
      <section className="gad-hero">
        <div className="gad-hero-icono" aria-hidden="true"><BookOpen size={28} /></div>
        <div>
          <h2>Guía del panel de administración</h2>
          <p>
            Aprende a moverte por el panel de SKYED {modulo === 'deportivo' ? 'Deportivo' : 'Social'}: qué hace cada sección,
            para qué sirve cada botón y cómo hacer las tareas del día a día. Si te quedas con dudas, pregúntale a SKAI.
          </p>
        </div>
      </section>

      <div className="gad-pestanas" role="tablist" aria-label="Partes de la guía">
        {pestanas.map(({ id, texto, icono: Icono }) => (
          <button
            key={id}
            type="button"
            role="tab"
            aria-selected={pestana === id}
            className={pestana === id ? 'activa' : ''}
            onClick={() => setPestana(id)}
            title={texto}
          >
            <Icono size={17} aria-hidden="true" /> {texto}
          </button>
        ))}
      </div>

      {/* ---------- Recorrido con capturas ---------- */}
      {pestana === 'recorrido' && (
        <section className="gad-panel" role="tabpanel" aria-label="Recorrido visual">
          <div className="gad-capturas" role="list" aria-label="Pantallas del panel">
            {guia.capturas.map((c) => (
              <button
                key={c.id}
                type="button"
                role="listitem"
                className={c.id === captura.id ? 'activa' : ''}
                onClick={() => { setCapturaId(c.id); setActivo(null); }}
                title={`Ver: ${c.titulo}`}
              >
                {c.titulo}
              </button>
            ))}
          </div>

          <div className="gad-recorrido">
            <figure className="gad-figura">
              <div className="gad-imagen">
                <img src={captura.imagen} alt={`Captura del panel: ${captura.titulo}`} loading="lazy" />
                {captura.marcadores.map((m, i) => (
                  <button
                    key={i}
                    type="button"
                    className={`gad-punto${activo === i ? ' activo' : ''}`}
                    style={{ left: `${Math.min(97, m.x)}%`, top: `${m.y}%` }}
                    onMouseEnter={() => setActivo(i)}
                    onFocus={() => setActivo(i)}
                    onClick={() => setActivo(i)}
                    aria-label={`${i + 1}. ${m.titulo}`}
                    title={m.titulo}
                  >
                    {i + 1}
                  </button>
                ))}
              </div>
              <figcaption>
                <MousePointerClick size={15} aria-hidden="true" /> {captura.descripcion}
              </figcaption>
            </figure>

            <div className="gad-leyenda">
              <h3>{captura.titulo}</h3>
              <ol>
                {captura.marcadores.map((m, i) => (
                  <li
                    key={i}
                    className={activo === i ? 'activo' : ''}
                    onMouseEnter={() => setActivo(i)}
                    onMouseLeave={() => setActivo(null)}
                  >
                    <span className="gad-num" aria-hidden="true">{i + 1}</span>
                    <div>
                      <strong>{m.titulo}</strong>
                      <p>{m.texto}</p>
                    </div>
                  </li>
                ))}
              </ol>
              {captura.seccion && (
                <button type="button" className="gad-ir" onClick={() => onIr(captura.seccion!)} title="Abrir esta sección del panel">
                  Ir a esta sección <ArrowRight size={16} aria-hidden="true" />
                </button>
              )}
            </div>
          </div>
        </section>
      )}

      {/* ---------- Qué hace cada sección ---------- */}
      {pestana === 'secciones' && (
        <section className="gad-panel" role="tabpanel" aria-label="Qué puedo hacer">
          <div className="gad-secciones">
            {guia.secciones.map((s) => (
              <button key={s.seccion} type="button" className="gad-seccion" onClick={() => onIr(s.seccion)} title={`Ir a ${s.nombre}`}>
                <strong>{s.nombre}</strong>
                <span>{s.texto}</span>
                <em>Ir a la sección <ArrowRight size={14} aria-hidden="true" /></em>
              </button>
            ))}
          </div>
        </section>
      )}

      {/* ---------- Paso a paso ---------- */}
      {pestana === 'tareas' && (
        <section className="gad-panel" role="tabpanel" aria-label="Paso a paso">
          <div className="gad-tareas">
            {guia.tareas.map((t, i) => {
              const abiertaEsta = abierta === i;
              return (
                <div key={t.titulo} className={`gad-tarea${abiertaEsta ? ' abierta' : ''}`}>
                  <button
                    type="button"
                    className="gad-tarea-cabeza"
                    aria-expanded={abiertaEsta}
                    onClick={() => setAbierta(abiertaEsta ? null : i)}
                    title={abiertaEsta ? 'Ocultar los pasos' : 'Ver los pasos'}
                  >
                    <span className="gad-num" aria-hidden="true">{i + 1}</span>
                    <strong>{t.titulo}</strong>
                    <ChevronDown size={18} aria-hidden="true" className="gad-flecha" />
                  </button>
                  {abiertaEsta && (
                    <div className="gad-tarea-cuerpo">
                      <ol>
                        {t.pasos.map((p) => <li key={p}>{p}</li>)}
                      </ol>
                      {t.nota && <p className="gad-nota">{t.nota}</p>}
                      {t.seccion && (
                        <button type="button" className="gad-ir" onClick={() => onIr(t.seccion!)} title="Abrir la sección para hacerlo">
                          Hacerlo ahora <ArrowRight size={16} aria-hidden="true" />
                        </button>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
}
