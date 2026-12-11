import { useEffect, useRef, useState } from 'react';
import { useParallaxHero } from '../../hooks/useParallaxHero';
import { Link } from 'react-router-dom';
import SportWrapper from '../../components/deportivo/SportWrapper';
import { eventoDeportivoService, type EventoDeportivo } from '../../services/deportivoService';
import { sportHeroSlides } from '../../data/sportHomeData';
import ExploradorDisciplinas from '../../components/deportivo/ExploradorDisciplinas';
import CintaFotos, { type FotoCinta } from '../../components/shared/CintaFotos';


const FEATURES = [
  { cls: 'purple', title: 'Rutas en el mapa', desc: 'Revisa el recorrido de cada evento con su ruta GPX antes de inscribirte', icon: <path d="M20 10c0 4.993-5.539 10.193-7.399 11.799a1 1 0 0 1-1.202 0C9.539 20.193 4 14.993 4 10a8 8 0 0 1 16 0" /> },
  { cls: 'amber', title: 'Inscripción en minutos', desc: 'Elige tu categoría, sube el comprobante de pago y queda registrada tu inscripción', icon: <path d="m13 2-2 2.5h3L12 7M10 14v-3M14 14v-3M11 19H6.5a3.5 3.5 0 0 1 0-7h.085M13 19h4.5a3.5 3.5 0 0 0 0-7h-.085" /> },
  { cls: 'teal', title: 'Tu entrada con QR', desc: 'Al aprobarse tu pago recibes un código QR para entrar al evento', icon: <><rect width="7" height="7" x="3" y="3" rx="1" /><rect width="7" height="7" x="14" y="3" rx="1" /><rect width="7" height="7" x="14" y="14" rx="1" /><rect width="7" height="7" x="3" y="14" rx="1" /></> },
  { cls: 'pink', title: 'Resultados por categoría', desc: 'Consulta tiempos y posiciones de cada evento cuando termina', icon: <path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6M18 9h1.5a2.5 2.5 0 0 0 0-5H18M4 22h16M10 14.66V17c0 .55-.47.98-.97 1.21C7.85 18.75 7 20.24 7 22M14 14.66V17c0 .55.47.98.97 1.21C16.15 18.75 17 20.24 17 22M18 2H6v7a6 6 0 0 0 12 0V2Z" /> },
  { cls: 'blue', title: 'Cuenta protegida', desc: 'Inicio de sesión seguro y tus datos visibles solo para ti y los organizadores', icon: <path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z" /> },
  { cls: 'green', title: 'Kit por talla', desc: 'Escoge la talla de tu kit al inscribirte y recógelo con tu QR', icon: <><rect width="20" height="14" x="2" y="5" rx="2" /><line x1="2" x2="22" y1="10" y2="10" /></> },
];

const STEPS = [
  { num: 1, title: 'Crea tu cuenta', desc: 'Regístrate gratis con tu documento y tu correo en menos de un minuto', icon: <><path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2" /><circle cx="12" cy="7" r="4" /></> },
  { num: 2, title: 'Elige tu evento', desc: 'Explora los eventos por disciplina y revisa su ruta, fecha, cupos y precio', icon: <><circle cx="11" cy="11" r="8" /><path d="m21 21-4.3-4.3" /></> },
  { num: 3, title: '¡A pedalear!', desc: 'Confirma tu inscripción, recibe tu QR y disfruta el evento con tu comunidad', icon: <><circle cx="18.5" cy="17.5" r="3.5" /><circle cx="5.5" cy="17.5" r="3.5" /><circle cx="15" cy="5" r="1" /><path d="M12 17.5V14l-3-3 4-3 2 3h2" /></> },
];

// Fotos de los recorridos (reemplazan la barra de cifras del inicio).
const FOTOS_RECORRIDOS: FotoCinta[] = [
  { src: '/assets/deportivo/event1.jpg', titulo: 'Ascensos en trocha', detalle: 'MTB en grupo' },
  { src: '/assets/deportivo/event2.jpg', titulo: 'Entre cultivos', detalle: 'Caminos de Aquitania' },
  { src: '/assets/deportivo/hero1.jpg', titulo: 'Miradores al lago', detalle: 'Lago de Tota' },
  { src: '/assets/deportivo/event3.jpg', titulo: 'Senderos de bosque', detalle: 'Single track' },
  { src: '/assets/deportivo/event6.jpg', titulo: 'Rutas de carretera', detalle: 'Ciclismo de ruta' },
  { src: '/assets/deportivo/event4.jpg', titulo: 'Orillas del lago', detalle: 'Recorridos de montaña' },
  { src: '/assets/deportivo/hero2.jpg', titulo: 'Salidas desde el pueblo', detalle: 'La comunidad en la calle' },
  { src: '/assets/deportivo/event5.jpg', titulo: 'Paisajes de Boyacá', detalle: 'Donde nacen nuestras rutas' },
];


export default function SportHome() {
  const heroRef = useRef<HTMLElement>(null);
  useParallaxHero(heroRef);
  const [slide, setSlide] = useState(0);
    const [eventos, setEventos] = useState<EventoDeportivo[]>([]);

  useEffect(() => {
    eventoDeportivoService
      .disponibles()
      .then((res) => setEventos(res.data))
      .catch(() => setEventos([]));
  }, []);

  useEffect(() => {
    const t = setInterval(() => setSlide((s) => (s + 1) % sportHeroSlides.length), 6000);
    return () => clearInterval(t);
  }, []);

  return (
    <SportWrapper>
      {/* HERO */}
      <section className="hero" aria-label="Galería principal" ref={heroRef}>
        <div className="slides">
          {sportHeroSlides.map((src, i) => (
            <div key={src} className={`slide ${i === slide ? 'active' : ''}`} style={{ backgroundImage: `url('${src}')` }} />
          ))}
        </div>
        <button title="Ver la diapositiva anterior" className="carousel-arrow prev" aria-label="Slide anterior" onClick={() => setSlide((s) => (s - 1 + sportHeroSlides.length) % sportHeroSlides.length)}>‹</button>
        <button title="Ver la diapositiva siguiente" className="carousel-arrow next" aria-label="Slide siguiente" onClick={() => setSlide((s) => (s + 1) % sportHeroSlides.length)}>›</button>
        <div className="hero-content">
          <span className="eyebrow">Temporada 2026 abierta</span>
          <h1>Vive el <em>ciclismo</em> como nunca antes</h1>
          <p>Inscríbete en los mejores eventos de ruta, MTB, gravel, pista y BMX. Una plataforma, miles de pedaladas.</p>
          <div className="hero-actions">
            <Link to="/deportivo/eventos" title="Ver los eventos disponibles" className="btn btn-primary">Ver eventos</Link>
          </div>
        </div>
        <div className="carousel-dots" role="tablist" aria-label="Navegación del carrusel">
          {sportHeroSlides.map((src, i) => (
            <button key={src} title={`Ir a la diapositiva ${i + 1}`} className={i === slide ? 'active' : ''} onClick={() => setSlide(i)} aria-label={`Ir a la diapositiva ${i + 1}`} />
          ))}
        </div>
      </section>

      {/* ELIGE TU DISCIPLINA (reemplaza las cifras) */}
      <ExploradorDisciplinas eventos={eventos} />

      {/* FEATURES */}
      <section className="skyed-features" aria-label="Características de SKYED">
        <h2 className="skyed-features__title">Todo lo que necesitas para participar</h2>
        <p className="skyed-features__sub">Descubre todo lo que ofrecemos para que puedas disfrutar al máximo de tu experiencia en SKYED.</p>
        <div className="skyed-features__grid">
          {FEATURES.map((f) => (
            <div key={f.title} className={`skyed-card skyed-card--${f.cls}`}>
              
              <div className="skyed-card__glow" />
              <div className="skyed-card__icon">
                <svg viewBox="0 0 24 24">{f.icon}</svg>
              </div>
              <h3 className="skyed-card__title">{f.title}</h3>
              <p className="skyed-card__desc">{f.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* STEPS */}
      <section className="skyed-steps" aria-label="Cómo funciona SKYED">
        <h2 className="skyed-steps__title">Así de fácil es participar</h2>
        <p className="skyed-steps__sub">En solo 3 pasos estarás disfrutando de tu evento favorito</p>
        <div className="skyed-steps__grid">
          {STEPS.map((s) => (
            <div key={s.num} className="skyed-step">
              <div className="skyed-step__bubble">
                <span className="skyed-step__num">{s.num}</span>
                <svg viewBox="0 0 24 24">{s.icon}</svg>
              </div>
              <h3 className="skyed-step__title">{s.title}</h3>
              <p className="skyed-step__desc">{s.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* RECORRIDOS: cinta de fotos en movimiento */}
      <CintaFotos
        variante="deportivo"
        etiqueta="Nuestros recorridos"
        titulo="Rutas que se viven pedal a pedal"
        descripcion="Trochas, carreteras y miradores de Boyacá: así se ven los caminos por donde ruedan los eventos de SKYED."
        filas={[FOTOS_RECORRIDOS]}
        enlace={{ texto: 'Ver eventos disponibles', to: '/deportivo/eventos' }}
      />

    </SportWrapper>
  );
}