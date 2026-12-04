import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useLocation } from 'react-router-dom';
import { useEntradaModulo } from '../principal/EntradaModulo';
import '../../styles/shared/cargaNavegacion.css';

/**
 * Pantalla de carga al cambiar de página (perfil, panel de administración,
 * Social, Deportivo...). Es la misma que se ve al recargar el navegador
 * (index.html), así el usuario percibe que la página se está cargando en vez
 * de verla aparecer de golpe.
 *
 * - Solo cambia el pathname: filtros (?q=) o anclas (#) no la muestran.
 * - Aparece en el mismo cuadro en que se monta la página nueva (useLayoutEffect),
 *   así nunca se alcanza a ver la página "de golpe" antes de la carga.
 * - Dura al menos MINIMO_MS y, si la página aún muestra su propio cargador
 *   (p. ej. el del panel de administración), espera a que termine (hasta
 *   MAXIMO_MS) para no encadenar dos pantallas de carga. Luego se desvanece.
 * - No se muestra si ya hay otra animación de entrada (al elegir Social o
 *   Deportivo en la principal) o la de iniciar/cerrar sesión.
 */
const MINIMO_MS = 650;
const SALIDA_MS = 280;
const MAXIMO_MS = 4000;
/** Cargadores propios de las páginas: mientras estén, la página no está lista. */
const CARGADORES_PAGINA = '.admin-loader';

type Modulo = 'principal' | 'social' | 'deportivo';

const LOGOS: Record<Modulo, string> = {
  principal: '/assets/principal/icon1.png',
  social: '/assets/social/logo_social.png',
  deportivo: '/assets/deportivo/logo_deportivo.png',
};

function moduloDe(ruta: string): Modulo {
  return ruta.startsWith('/social') ? 'social' : ruta.startsWith('/deportivo') ? 'deportivo' : 'principal';
}

/** Qué se está cargando, en palabras de la persona. */
function textoDe(ruta: string): string {
  if (/\/perfil(\/|$)/.test(ruta)) return 'Cargando tu perfil…';
  if (/^\/(social|deportivo)\/admin|^\/admin/.test(ruta)) return 'Cargando el panel de administración…';
  if (/\/ayuda(\/|$)/.test(ruta)) return 'Cargando el centro de ayuda…';
  if (/\/inscripcion\//.test(ruta)) return 'Preparando tu inscripción…';
  if (/\/reservar$/.test(ruta)) return 'Preparando tu cotización…';
  if (/\/(pqr|notificaciones|mi-entrada)$/.test(ruta)) return 'Cargando tu información…';
  if (/\/eventos/.test(ruta)) return 'Cargando eventos…';
  if (ruta.startsWith('/social')) return 'Cargando SKYED Social…';
  if (ruta.startsWith('/deportivo')) return 'Cargando SKYED Deportivo…';
  return 'Cargando SKYED…';
}

export default function CargaNavegacion() {
  const { pathname } = useLocation();
  const { entrando } = useEntradaModulo();
  const anterior = useRef(pathname);
  const [carga, setCarga] = useState<{ ruta: string; fase: 'entra' | 'sale' } | null>(null);
  const timers = useRef<number[]>([]);

  // useLayoutEffect: corre antes de que el navegador pinte la página nueva.
  useLayoutEffect(() => {
    if (pathname === anterior.current) return;
    anterior.current = pathname;

    // Otra animación ya cubre el cambio de página.
    if (entrando || document.querySelector('.ts-overlay')) return;

    timers.current.forEach((t) => window.clearTimeout(t));
    setCarga({ ruta: pathname, fase: 'entra' });

    const inicio = Date.now();
    const salir = () => {
      setCarga((c) => (c ? { ...c, fase: 'sale' } : c));
      timers.current.push(window.setTimeout(() => setCarga(null), SALIDA_MS));
    };
    const revisar = () => {
      const pendiente = document.querySelector(CARGADORES_PAGINA) && Date.now() - inicio < MAXIMO_MS;
      if (pendiente) timers.current.push(window.setTimeout(revisar, 120));
      else salir();
    };
    timers.current = [window.setTimeout(revisar, MINIMO_MS)];
  }, [pathname, entrando]);

  useEffect(() => () => timers.current.forEach((t) => window.clearTimeout(t)), []);

  if (!carga) return null;
  const modulo = moduloDe(carga.ruta);

  return createPortal(
    <div className={`cn-overlay cn-${modulo} is-${carga.fase}`} role="status" aria-live="polite" aria-busy={carga.fase === 'entra'}>
      <div className="cn-centro">
        <div className="cn-aro"><img src={LOGOS[modulo]} alt="" /></div>
        <p>{textoDe(carga.ruta)}</p>
      </div>
    </div>,
    document.body,
  );
}
