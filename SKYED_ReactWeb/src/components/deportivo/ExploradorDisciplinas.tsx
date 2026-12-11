import { useId, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import type { EventoDeportivo } from '../../services/deportivoService';
import '../../styles/shared/exploradores.css';

/**
 * "Elige tu disciplina" del inicio de Deportivo (donde antes iban las cifras).
 * Cada disciplina dibuja su perfil de elevación y muestra datos reales: cuántos
 * eventos abiertos tiene y cuál es el próximo.
 */

interface Disciplina {
  id: string;
  nombre: string;
  icono: string;
  frase: string;
  descripcion: string;
  terreno: string;
  bici: string;
  perfil: string; // trazo SVG (viewBox 0 0 600 170)
}

const DISCIPLINAS: Disciplina[] = [
  {
    id: 'ruta', nombre: 'Ruta', icono: 'ti-road',
    frase: 'Ritmo, asfalto y altos de montaña',
    descripcion: 'Recorridos por carretera entre pueblos, con subidas largas y descensos rápidos. Ideal si te gusta rodar en grupo y medir tu resistencia.',
    terreno: 'Carretera', bici: 'Bicicleta de ruta',
    perfil: 'M0 150 C60 148 90 120 140 112 S230 70 280 64 S360 92 400 80 S500 30 540 34 S590 60 600 58',
  },
  {
    id: 'mtb', nombre: 'MTB', icono: 'ti-mountain',
    frase: 'Trochas, bosque y senderos técnicos',
    descripcion: 'Subidas exigentes, raíces y piedra suelta donde manda el control de la bicicleta. Las travesías por las veredas de Boyacá son su terreno.',
    terreno: 'Montaña y senderos', bici: 'Bicicleta de montaña',
    perfil: 'M0 150 L40 120 L70 132 L105 82 L130 100 L170 44 L200 72 L230 58 L270 110 L300 90 L340 30 L370 66 L410 52 L450 104 L490 80 L530 40 L570 72 L600 64',
  },
  {
    id: 'gravel', nombre: 'Gravel', icono: 'ti-route',
    frase: 'Caminos destapados, largos y rápidos',
    descripcion: 'Lo mejor de la ruta y la montaña: caminos de tierra entre cultivos y lagos, con un ritmo constante y paisajes abiertos.',
    terreno: 'Destapado', bici: 'Bicicleta gravel',
    perfil: 'M0 140 C50 130 80 100 130 104 S210 130 260 118 S330 80 380 84 S450 110 500 98 S570 70 600 74',
  },
  {
    id: 'pista', nombre: 'Pista', icono: 'ti-brand-speedtest',
    frase: 'Velocidad pura en velódromo',
    descripcion: 'Pruebas cortas y por tiempos sobre un óvalo sin desnivel. Aquí gana quien sostiene la mayor velocidad.',
    terreno: 'Velódromo', bici: 'Bicicleta de pista',
    perfil: 'M0 118 C100 118 100 102 200 102 S300 118 400 118 S500 102 600 102',
  },
  {
    id: 'bmx', nombre: 'BMX', icono: 'ti-bike',
    frase: 'Saltos, peraltes y explosividad',
    descripcion: 'Circuitos cortos con rampas y curvas peraltadas. Arranques explosivos y mucha técnica en cada salto.',
    terreno: 'Circuito con rampas', bici: 'Bicicleta BMX',
    perfil: 'M0 140 L60 140 Q85 80 110 140 L150 140 Q175 92 200 140 Q225 92 250 140 L300 140 Q330 70 360 140 L410 140 Q435 96 460 140 Q485 96 510 140 L600 140',
  },
];

function fechaCorta(fecha: string): string {
  const f = new Date(`${fecha.slice(0, 10)}T12:00:00`);
  return Number.isNaN(f.getTime())
    ? fecha.slice(0, 10)
    : f.toLocaleDateString('es-CO', { day: 'numeric', month: 'long' });
}

export default function ExploradorDisciplinas({ eventos }: { eventos: EventoDeportivo[] }) {
  const [activa, setActiva] = useState('mtb');
  const idBase = useId();
  const d = DISCIPLINAS.find((x) => x.id === activa) ?? DISCIPLINAS[0];

  const porDisciplina = useMemo(() => {
    const mapa: Record<string, EventoDeportivo[]> = {};
    for (const e of eventos) (mapa[e.categoria] ??= []).push(e);
    for (const lista of Object.values(mapa)) lista.sort((a, b) => a.fecha.localeCompare(b.fecha));
    return mapa;
  }, [eventos]);

  const abiertos = porDisciplina[d.id] ?? [];
  const proximo = abiertos[0];
  const gradiente = `${idBase}-relleno`;

  return (
    <div className="expd" role="region" aria-label="Elige tu disciplina">
      <div className="expd-cabecera">
        <span className="expd-etiqueta">Elige tu disciplina</span>
        <h2 className="expd-titulo">¿Cómo te gusta rodar?</h2>
        <p className="expd-texto">Cada disciplina tiene su terreno y su perfil. Elige la tuya y te mostramos los eventos abiertos.</p>
      </div>

      <div className="expd-chips" role="tablist" aria-label="Disciplinas">
        {DISCIPLINAS.map((x) => (
          <button
            key={x.id}
            type="button"
            role="tab"
            aria-selected={x.id === activa}
            className={`expd-chip${x.id === activa ? ' activa' : ''}`}
            onClick={() => setActiva(x.id)}
          >
            <i className={`ti ${x.icono}`} aria-hidden="true" /> {x.nombre}
            {(porDisciplina[x.id]?.length ?? 0) > 0 && <span className="expd-chip-num">{porDisciplina[x.id].length}</span>}
          </button>
        ))}
      </div>

      <div className="expd-panel" role="tabpanel" key={d.id}>
        <div className="expd-info">
          <span className="expd-icono" aria-hidden="true"><i className={`ti ${d.icono}`} /></span>
          <h3>{d.nombre}</h3>
          <p className="expd-frase">{d.frase}</p>
          <p className="expd-desc">{d.descripcion}</p>
          <ul className="expd-datos">
            <li><i className="ti ti-map-2" aria-hidden="true" /> {d.terreno}</li>
            <li><i className="ti ti-bike" aria-hidden="true" /> {d.bici}</li>
          </ul>

          {proximo ? (
            <div className="expd-proximo">
              <span>Próximo evento</span>
              <strong>{proximo.nombre}</strong>
              <small><i className="ti ti-calendar" aria-hidden="true" /> {fechaCorta(proximo.fecha)} · <i className="ti ti-map-pin" aria-hidden="true" /> {proximo.ubicacion}</small>
            </div>
          ) : (
            <div className="expd-proximo expd-proximo--vacio">
              <span>Próximamente</span>
              <strong>Pronto publicaremos eventos de {d.nombre}</strong>
            </div>
          )}

          <div className="expd-acciones">
            {proximo && (
              <Link to={`/deportivo/eventos/${proximo.id}`} className="expd-boton" title={`Ver ${proximo.nombre}`}>
                Ver el evento <i className="ti ti-arrow-right" aria-hidden="true" />
              </Link>
            )}
            <Link to={`/deportivo/eventos?categoria=${d.id}`} className="expd-enlace" title={`Ver los eventos de ${d.nombre}`}>
              {abiertos.length > 1 ? `Ver los ${abiertos.length} eventos de ${d.nombre}` : `Eventos de ${d.nombre}`}
            </Link>
          </div>
        </div>

        <figure className="expd-perfil" aria-label={`Perfil típico de ${d.nombre}`}>
          <svg viewBox="0 0 600 170" preserveAspectRatio="none" aria-hidden="true">
            <defs>
              <linearGradient id={gradiente} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="var(--expd-acento)" stopOpacity="0.35" />
                <stop offset="100%" stopColor="var(--expd-acento)" stopOpacity="0" />
              </linearGradient>
            </defs>
            {[40, 80, 120].map((y) => <line key={y} x1="0" x2="600" y1={y} y2={y} className="expd-guia" />)}
            <path d={`${d.perfil} L600 170 L0 170 Z`} fill={`url(#${gradiente})`} className="expd-area" />
            <path d={d.perfil} className="expd-linea" pathLength={1} />
          </svg>
          <figcaption>
            <span><i className="ti ti-flag" aria-hidden="true" /> Salida</span>
            <span>Perfil típico de {d.nombre.toLowerCase()}</span>
            <span><i className="ti ti-flag-filled" aria-hidden="true" /> Meta</span>
          </figcaption>
        </figure>
      </div>
    </div>
  );
}
