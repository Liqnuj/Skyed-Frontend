import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { socialEvents } from '../../data/socialData';
import '../../styles/shared/exploradores.css';

/**
 * "Elige tu celebración" del inicio de Social (donde antes iban las cifras).
 * Sin fotos para no repetir las de la galería: una lista de tipos de evento
 * y, al elegir uno, qué incluye, los estilos disponibles y el botón para
 * cotizar con ese tipo ya escogido en el formulario.
 */

interface Celebracion {
  cat: string;
  nombre: string;
  tipo: string; // nombre del tipo de evento en la base (tipo_evento)
  icono: string;
  frase: string;
}

const CELEBRACIONES: Celebracion[] = [
  { cat: 'bodas', nombre: 'Bodas', tipo: 'Boda', icono: 'ti-heart', frase: 'El día que van a recordar toda la vida' },
  { cat: 'quinceaneras', nombre: 'Quinceañeras', tipo: 'Quinceañera', icono: 'ti-crown', frase: 'Una noche de gala hecha a su medida' },
  { cat: 'cumpleanios', nombre: 'Cumpleaños y grados', tipo: 'Cumpleaños', icono: 'ti-cake', frase: 'Celebraciones con tu estilo y tu gente' },
  { cat: 'corporativos', nombre: 'Corporativos', tipo: 'Corporativo', icono: 'ti-briefcase', frase: 'Lanzamientos, convenciones y cenas de gala' },
  { cat: 'baby', nombre: 'Baby shower', tipo: 'Baby shower', icono: 'ti-baby-carriage', frase: 'Detalles con ternura para recibir al bebé' },
];

/** "$18.500.000" -> 18500000 */
const aNumero = (precio: string) => Number(precio.replace(/[^\d]/g, '')) || 0;

export default function ExploradorCelebraciones() {
  const [activa, setActiva] = useState('bodas');
  const c = CELEBRACIONES.find((x) => x.cat === activa) ?? CELEBRACIONES[0];

  const resumen = useMemo(() => {
    const mapa: Record<string, { estilos: string[]; incluye: string[]; desde: string; invitados: number; descripcion: string }> = {};
    for (const cel of CELEBRACIONES) {
      const lista = socialEvents.filter((e) => e.cat === cel.cat);
      if (!lista.length) continue;
      const masEconomico = [...lista].sort((a, b) => aNumero(a.price) - aNumero(b.price))[0];
      mapa[cel.cat] = {
        estilos: lista.map((e) => e.title),
        incluye: lista[0].includes.slice(0, 6),
        desde: masEconomico.price,
        invitados: Math.max(...lista.map((e) => e.guests)),
        descripcion: lista[0].desc,
      };
    }
    return mapa;
  }, []);

  const r = resumen[c.cat];

  return (
    <div className="expc" role="region" aria-label="Elige tu celebración">
      <div className="expc-cabecera">
        <span className="expc-etiqueta">Elige tu celebración</span>
        <h2 className="expc-titulo">¿Qué vamos a <em>celebrar</em>?</h2>
        <p className="expc-texto">Escoge el tipo de evento y te mostramos lo que preparamos para él.</p>
      </div>

      <div className="expc-cuerpo">
        <ol className="expc-lista" role="tablist" aria-label="Tipos de celebración">
          {CELEBRACIONES.map((x, i) => (
            <li key={x.cat}>
              <button
                type="button"
                role="tab"
                aria-selected={x.cat === activa}
                className={`expc-opcion${x.cat === activa ? ' activa' : ''}`}
                onClick={() => setActiva(x.cat)}
              >
                <span className="expc-num">{String(i + 1).padStart(2, '0')}</span>
                <span className="expc-nombre">{x.nombre}</span>
                <i className="ti ti-arrow-right expc-flecha" aria-hidden="true" />
              </button>
            </li>
          ))}
        </ol>

        <div className="expc-panel" role="tabpanel" key={c.cat}>
          <div className="expc-panel-cabecera">
            <span className="expc-icono" aria-hidden="true"><i className={`ti ${c.icono}`} /></span>
            <div>
              <h3>{c.nombre}</h3>
              <p>{c.frase}</p>
            </div>
          </div>

          {r && (
            <>
              <p className="expc-desc">{r.descripcion}</p>

              <div className="expc-datos">
                <div><span>Desde</span><strong>{r.desde}</strong></div>
                <div><span>Hasta</span><strong>{r.invitados} invitados</strong></div>
                <div><span>Estilos</span><strong>{r.estilos.length}</strong></div>
              </div>

              <h4>Lo que preparamos</h4>
              <ul className="expc-incluye">
                {r.incluye.map((item) => <li key={item}><i className="ti ti-sparkles" aria-hidden="true" /> {item}</li>)}
              </ul>

              <p className="expc-estilos"><strong>Estilos:</strong> {r.estilos.join(' · ')}</p>
            </>
          )}

          <div className="expc-acciones">
            <Link to={`/social/reservar?tipo=${encodeURIComponent(c.tipo)}`} className="expc-boton" title={`Cotizar ${c.nombre.toLowerCase()}`}>
              Cotizar mi evento <i className="ti ti-arrow-right" aria-hidden="true" />
            </Link>
            <Link to="/social/eventos" className="expc-enlace" title="Ver todos los eventos">Ver estilos y precios</Link>
          </div>
        </div>
      </div>
    </div>
  );
}
