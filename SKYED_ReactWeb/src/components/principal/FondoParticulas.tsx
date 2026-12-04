import { useEffect, useRef } from 'react';

/**
 * Fondo animado de partículas (inicio de sesión). Puntos pequeños con los
 * colores de SKYED (turquesa deportivo y morado social) que flotan despacio,
 * unidos por líneas muy tenues cuando están cerca. Pensado para no distraer:
 * poca opacidad, movimiento lento y sin seguir al mouse.
 *
 * - Se adapta al modo claro/oscuro (lee si hay un .dark-mode por encima).
 * - Con "reducir movimiento" del sistema se dibuja una sola vez, quieto.
 * - El navegador pausa la animación cuando la pestaña no está visible.
 */
type Particula = { x: number; y: number; vx: number; vy: number; r: number; color: 0 | 1 };

const COLORES = {
  claro: { puntos: ['44, 156, 175', '156, 2, 174'], alfaPunto: 0.45, alfaLinea: 0.1 },
  oscuro: { puntos: ['127, 227, 238', '214, 140, 255'], alfaPunto: 0.55, alfaLinea: 0.12 },
} as const;
const DISTANCIA_LINEA = 130;

export default function FondoParticulas() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;

    const quieto = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let particulas: Particula[] = [];
    let ancho = 0;
    let alto = 0;
    let marco = 0;

    const crear = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      ancho = canvas.clientWidth;
      alto = canvas.clientHeight;
      canvas.width = Math.round(ancho * dpr);
      canvas.height = Math.round(alto * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const cantidad = Math.min(85, Math.round((ancho * alto) / 15000));
      particulas = Array.from({ length: cantidad }, (_, i) => {
        const angulo = Math.random() * Math.PI * 2;
        const velocidad = 0.12 + Math.random() * 0.22;
        return {
          x: Math.random() * ancho,
          y: Math.random() * alto,
          vx: Math.cos(angulo) * velocidad,
          vy: Math.sin(angulo) * velocidad,
          r: 1 + Math.random() * 1.8,
          color: (i % 2) as 0 | 1,
        };
      });
    };

    const dibujar = () => {
      const tema = canvas.closest('.dark-mode') ? COLORES.oscuro : COLORES.claro;
      ctx.clearRect(0, 0, ancho, alto);

      for (let i = 0; i < particulas.length; i++) {
        const a = particulas[i];
        for (let j = i + 1; j < particulas.length; j++) {
          const b = particulas[j];
          const dx = a.x - b.x;
          const dy = a.y - b.y;
          const d2 = dx * dx + dy * dy;
          if (d2 > DISTANCIA_LINEA * DISTANCIA_LINEA) continue;
          const alfa = tema.alfaLinea * (1 - Math.sqrt(d2) / DISTANCIA_LINEA);
          ctx.strokeStyle = `rgba(${tema.puntos[a.color]}, ${alfa})`;
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(a.x, a.y);
          ctx.lineTo(b.x, b.y);
          ctx.stroke();
        }
      }
      for (const p of particulas) {
        ctx.fillStyle = `rgba(${tema.puntos[p.color]}, ${tema.alfaPunto})`;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fill();
      }
    };

    const mover = () => {
      for (const p of particulas) {
        p.x += p.vx;
        p.y += p.vy;
        // Al salir por un borde reaparece por el contrario.
        if (p.x < -10) p.x = ancho + 10;
        else if (p.x > ancho + 10) p.x = -10;
        if (p.y < -10) p.y = alto + 10;
        else if (p.y > alto + 10) p.y = -10;
      }
    };

    const ciclo = () => {
      mover();
      dibujar();
      marco = window.requestAnimationFrame(ciclo);
    };

    crear();
    if (quieto) dibujar();
    else marco = window.requestAnimationFrame(ciclo);

    // Si cambia el tamaño, se reparten de nuevo; si cambia el tema y está quieto, se redibuja.
    const alCambiarTamano = new ResizeObserver(() => { crear(); if (quieto) dibujar(); });
    alCambiarTamano.observe(canvas);
    const alCambiarTema = new MutationObserver(() => { if (quieto) dibujar(); });
    const raiz = canvas.closest('.mod-principal');
    if (raiz) alCambiarTema.observe(raiz, { attributes: true, attributeFilter: ['class'] });

    return () => {
      window.cancelAnimationFrame(marco);
      alCambiarTamano.disconnect();
      alCambiarTema.disconnect();
    };
  }, []);

  return <canvas ref={ref} className="reg-particulas" aria-hidden="true" />;
}
