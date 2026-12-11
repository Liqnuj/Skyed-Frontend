import { useEffect, type RefObject } from 'react';

/**
 * Efecto "parallax" del carrusel principal (inicio de Deportivo y Social).
 *
 * Mientras se baja por la página, escribe en el elemento dos variables CSS:
 *   --parallax    -> píxeles recorridos (0 hasta el alto del carrusel)
 *   --parallax-p  -> lo mismo de 0 a 1
 * El CSS las usa para que la imagen suba más despacio que la página y se
 * acerque un poco. Con "reducir movimiento" activado no hace nada.
 */
export function useParallaxHero(ref: RefObject<HTMLElement | null>) {
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    let cuadro = 0;
    const actualizar = () => {
      cuadro = 0;
      // Se busca en cada llamada: algunas páginas muestran el carrusel un
      // instante después de montarse (pantalla de carga).
      const el = ref.current;
      if (!el) return;
      const alto = el.offsetHeight || 1;
      const recorrido = Math.min(Math.max(window.scrollY, 0), alto);
      el.style.setProperty('--parallax', `${recorrido}px`);
      el.style.setProperty('--parallax-p', (recorrido / alto).toFixed(3));
    };
    const pedir = () => {
      if (!cuadro) cuadro = window.requestAnimationFrame(actualizar);
    };

    actualizar();
    const inicial = window.setTimeout(actualizar, 400);
    window.addEventListener('scroll', pedir, { passive: true });
    window.addEventListener('resize', pedir);
    return () => {
      window.removeEventListener('scroll', pedir);
      window.removeEventListener('resize', pedir);
      window.clearTimeout(inicial);
      if (cuadro) window.cancelAnimationFrame(cuadro);
    };
  }, [ref]);
}
