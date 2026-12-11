import { useState } from 'react';
import { Link, Navigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import PrincipalWrapper from '../../components/principal/PrincipalWrapper';
import PrincipalNav from '../../components/principal/PrincipalNav';
import PrincipalFooter from '../../components/principal/PrincipalFooter';
import { useEnlaceEntrada } from '../../components/principal/EntradaModulo';
import { rutaPerfil } from '../../utils/siteContext';
import '../../styles/principal/secciones.css';

const TICKER_ITEMS: [string, string, string][] = [
  ['g', 'ti-confetti', 'Bodas'],
  ['t', 'ti-bike', 'Ciclismo de ruta'],
  ['g', 'ti-star', 'Quinceañeras'],
  ['t', 'ti-mountain', 'MTB'],
  ['g', 'ti-building', 'Corporativos'],
  ['t', 'ti-trophy', 'Competencias Gravel'],
  ['g', 'ti-heart', 'Cumpleaños'],
  ['t', 'ti-flag', 'BMX'],
  ['g', 'ti-music', 'Lanzamientos'],
  ['t', 'ti-users', '25K ciclistas activos'],
];

/** "Dos mundos": cada fila empareja una función de Social con una de Deportivo. */
const FILAS_MUNDOS: Array<{ social: [string, string, string]; deportivo: [string, string, string] }> = [
  {
    social: ['ti-building-carousel', 'Eventos y lugares', 'Explora bodas, quinceañeras y corporativos, y los lugares con su capacidad y precio de referencia.'],
    deportivo: ['ti-route', 'Rutas en el mapa', 'Revisa el recorrido de cada evento con su ruta GPX, distancia y desnivel antes de inscribirte.'],
  },
  {
    social: ['ti-file-invoice', 'Cotiza en minutos', 'Cuéntanos tu idea en un formulario por pasos y envíala al WhatsApp de logística con un clic.'],
    deportivo: ['ti-id-badge', 'Inscripción y kit', 'Elige tu categoría y la talla de tu kit, y sube el comprobante de pago desde tu cuenta.'],
  },
  {
    social: ['ti-progress-check', 'Sigue tu reserva', 'Mira en tu perfil cada etapa: en revisión, en planificación, confirmada y el día del evento.'],
    deportivo: ['ti-qrcode', 'Entrada con QR', 'Al aprobarse tu pago recibes un código QR para entrar al evento y reclamar tu kit.'],
  },
  {
    social: ['ti-message-2', 'PQRS con radicado', 'Radica peticiones, quejas o reclamos y sigue la respuesta con su número de radicado.'],
    deportivo: ['ti-trophy', 'Resultados por categoría', 'Consulta tiempos y posiciones de cada evento y guarda tu historial de carreras.'],
  },
];

const VALORES: [string, string, string][] = [
  ['ti-diamond', 'Excelencia', 'Cada detalle, bien hecho.'],
  ['ti-flame', 'Pasión', 'Amamos lo que celebramos.'],
  ['ti-bulb', 'Innovación', 'Tecnología al servicio de la gente.'],
  ['ti-heart-handshake', 'Compromiso', 'Contigo de principio a fin.'],
];

export default function HomePage() {
  const { user, verificando } = useAuth();
  const [esperandoVerificacion, setEsperandoVerificacion] = useState(false);
  const esAdmin = user?.roles.some((rol) => rol === 'adminDeportivo' || rol === 'adminSocial') ?? false;
  const destino = !user ? '/login' : rutaPerfil(esAdmin);
  // Entrar a cada módulo sin recargar la página y con su animación de entrada.
  const enlaceSocial = useEnlaceEntrada('social');
  const enlaceDeportivo = useEnlaceEntrada('deportivo');

  if (esperandoVerificacion && !verificando) {
    return <Navigate to={destino} replace />;
  }

  return (
    <PrincipalWrapper>
      <PrincipalNav />

      {/* ===== HERO ===== */}
      <section className="hero" id="inicio">
        <div className="hero-bg"></div>
          <div className="hero-text">

            <div className="hero-badge">
              <span></span>
              COLOMBIA · PLATAFORMA DE EVENTOS
            </div>

            <h1>
              Celebra la vida.
              <br />

              <span className="purple-text">
                Eventos sociales
              </span>{" "}
              &amp;
              <br />

              <span className="cyan-text">
                deportivos
              </span>{" "}
              en un solo lugar.
            </h1>

            <p className="hero-descripcion">
              Un universo donde los sueños se convierten en momentos reales.
              <br />
              Escoge tu mundo y empieza a vivir la experiencia.
            </p>

          </div>
        </section>

      {/* ===== CHOOSE ===== */}
      <section className="choose-section" id="mundos">
        <br /><br />
        <p className="choose-label">Elige tu destino</p>
        <div className="choose-wrap">
          <div className="choose-half choose-social">
            <div className="choose-orb orb-s1" />
            <div className="choose-orb orb-s2" />
            <div className="choose-icon-wrap"><i className="ti ti-confetti" /></div>
            <div className="choose-tag">Eventos sociales</div>
            <div className="choose-name">SKYED<br />Social</div>
            <p className="choose-desc">
              Diseñamos experiencias que emocionan. Desde bodas íntimas hasta grandes
              corporativos, cada evento es único como tú.
            </p>
            <ul className="choose-features">
              <li><span className="feat-dot" />Bodas &amp; celebraciones de lujo</li>
              <li><span className="feat-dot" />Quinceañeras y cumpleaños temáticos</li>
              <li><span className="feat-dot" />Eventos corporativos y lanzamientos</li>
              <li><span className="feat-dot" />Cotización personalizada en línea</li>
              <li><span className="feat-dot" />Coordinación total del evento</li>
            </ul>
            <a {...enlaceSocial} className="big-btn" title="Entrar a SKYED Social: bodas, quinceañeras y eventos corporativos">
              <span>Ingresar a SKYEDSocial</span>
              <div className="big-btn-arrow"><i className="ti ti-arrow-right" /></div>
            </a>
            <div className="choose-stats">
              <div className="cs"><div className="cs-num">850+</div><div className="cs-lbl">Eventos</div></div>
              <div className="cs"><div className="cs-num">98%</div><div className="cs-lbl">Satisfacción</div></div>
              <div className="cs"><div className="cs-num">12</div><div className="cs-lbl">Años</div></div>
            </div>
          </div>

          <div className="choose-half choose-sport">
            <div className="choose-orb orb-d1" />
            <div className="choose-orb orb-d2" />
            <div className="choose-icon-wrap"><i className="ti ti-bike" /></div>
            <div className="choose-tag">Eventos deportivos</div>
            <div className="choose-name">SKYED<br />Deportivo</div>
            <p className="choose-desc">
              La plataforma número uno del ciclismo colombiano. Inscríbete, compite
              y forma parte de la comunidad más grande sobre dos ruedas.
            </p>
            <ul className="choose-features">
              <li><span className="feat-dot" />Eventos de ruta, MTB, gravel y BMX</li>
              <li><span className="feat-dot" />Inscripción 100% en línea</li>
              <li><span className="feat-dot" />Dashboard del participante</li>
              <li><span className="feat-dot" />Rankings y resultados en tiempo real</li>
              <li><span className="feat-dot" />Kits y dorsales personalizados</li>
            </ul>
            <a {...enlaceDeportivo} className="big-btn" title="Entrar a SKYED Deportivo: inscríbete a eventos de ciclismo">
              <span>Ingresar a SKYEDDeportivo</span>
              <div className="big-btn-arrow"><i className="ti ti-arrow-right" /></div>
            </a>
            <div className="choose-stats">
              <div className="cs"><div className="cs-num">120+</div><div className="cs-lbl">Eventos</div></div>
              <div className="cs"><div className="cs-num">25K</div><div className="cs-lbl">Ciclistas</div></div>
              <div className="cs"><div className="cs-num">72%</div><div className="cs-lbl">Repiten</div></div>
            </div>
          </div>
        </div>
      </section>

      {/* ===== TICKER ===== */}
      <div className="ticker-wrap">
        <div className="ticker-track">
          {[...TICKER_ITEMS, ...TICKER_ITEMS].map(([cls, icon, label], i) => (
            <span className={`ticker-item ${cls}`} key={i}><i className={`ti ${icon}`} /><span>{label}</span></span>
          ))}
        </div>
      </div>

      {/* ===== QUÉ ENCONTRARÁS ===== */}
      <section className="section section-find" id="encontraras">
        <p className="section-eyebrow muted">Qué encontrarás</p>
        <h2>Dos mundos, infinitas experiencias</h2>
        <p className="section-sub">Cada plataforma fue diseñada con un propósito claro: darte exactamente lo que necesitas.</p>

        <div className="mundos">
          <div className="mundos-cabeceras">
            <a {...enlaceSocial} className="mundos-cab mundos-cab--social" title="Entrar a SkyedSocial">
              <span className="mundos-cab-icono" aria-hidden="true"><i className="ti ti-confetti" /></span>
              <span className="mundos-cab-nombre">SkyedSocial</span>
              <strong>Celebraciones a tu medida</strong>
              <span className="mundos-cab-texto">Bodas, quinceañeras, cumpleaños y eventos corporativos.</span>
              <span className="mundos-cab-entrar">Entrar <i className="ti ti-arrow-right" aria-hidden="true" /></span>
            </a>

            <span className="mundos-orbe" aria-hidden="true"><span>SKY<em>ED</em></span></span>

            <a {...enlaceDeportivo} className="mundos-cab mundos-cab--deportivo" title="Entrar a SKYED Deportivo">
              <span className="mundos-cab-icono" aria-hidden="true"><i className="ti ti-bike" /></span>
              <span className="mundos-cab-nombre">SKYED Deportivo</span>
              <strong>Ciclismo por Boyacá</strong>
              <span className="mundos-cab-texto">Ruta, MTB y gravel: inscríbete, paga y recibe tu QR.</span>
              <span className="mundos-cab-entrar">Entrar <i className="ti ti-arrow-right" aria-hidden="true" /></span>
            </a>
          </div>

          <ol className="mundos-filas">
            {FILAS_MUNDOS.map(({ social, deportivo }, i) => (
              <li key={social[1]} className="mundos-fila">
                <div className="mundos-item mundos-item--social">
                  <div>
                    <h4>{social[1]}</h4>
                    <p>{social[2]}</p>
                  </div>
                  <span className="mundos-item-icono" aria-hidden="true"><i className={`ti ${social[0]}`} /></span>
                </div>
                <span className="mundos-nodo" aria-hidden="true">{String(i + 1).padStart(2, '0')}</span>
                <div className="mundos-item mundos-item--deportivo">
                  <span className="mundos-item-icono" aria-hidden="true"><i className={`ti ${deportivo[0]}`} /></span>
                  <div>
                    <h4>{deportivo[1]}</h4>
                    <p>{deportivo[2]}</p>
                  </div>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <div className="divider" />

      {/* ===== MISIÓN / VISIÓN / VALORES ===== */}
      <section className="section section-mv" id="quienes">
        <p className="section-eyebrow muted">Quiénes somos</p>
        <h2>Nuestra esencia</h2>
        <p className="section-sub">Lo que nos mueve, hacia dónde vamos y cómo trabajamos.</p>

        <div className="esencia">
          <div className="esencia-intro">
            <p className="esencia-frase">Somos el puente entre lo que <em>sueñas</em> y lo que <em>vives</em>.</p>
            <div className="esencia-origen">
              <p>Nacimos en Sogamoso, Boyacá, para que celebrar un momento especial y vivir una competencia sea igual de fácil.</p>
              <span className="esencia-sello"><i className="ti ti-map-pin" aria-hidden="true" /> Hecho en Boyacá, Colombia</span>
            </div>
          </div>

          <div className="esencia-pilares">
            <article className="esencia-pilar">
              <span className="esencia-num">01</span>
              <h3>Misión</h3>
              <p>Crear y gestionar eventos sociales y deportivos con tecnología, pasión y atención al detalle, para que cada momento sea único e inolvidable.</p>
            </article>
            <article className="esencia-pilar">
              <span className="esencia-num">02</span>
              <h3>Visión</h3>
              <p>Ser la plataforma de eventos de referencia en Colombia, conectando personas a través de experiencias que transformen vidas.</p>
            </article>
            <article className="esencia-pilar">
              <span className="esencia-num">03</span>
              <h3>Valores</h3>
              <ul className="esencia-valores">
                {VALORES.map(([icono, nombre, texto]) => (
                  <li key={nombre}>
                    <i className={`ti ${icono}`} aria-hidden="true" />
                    <span><strong>{nombre}.</strong> {texto}</span>
                  </li>
                ))}
              </ul>
            </article>
          </div>
        </div>
      </section>

      <div className="divider" />

      {/* ===== QUOTE ===== */}
      <section className="quote-section">
        <span className="quote-mark">"</span>
        <p className="quote-text">Cada evento que organizamos es una historia que alguien contará por el resto de su vida. Eso es lo que nos mueve cada día.</p>
        <p className="quote-author">— Equipo SKYED Universe · Colombia</p>
      </section>

      {/* ===== CTA ===== */}
      <section className="cta-section" id="unete">
        <div className="cta-blob cta-blob--left" />
        <div className="cta-blob cta-blob--right" />
        <div className="cta-inner">
          <span className="cta-badge">
            <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" />
            </svg>
            Únete a la comunidad
          </span>
          <h2 className="cta-title">¿Listo para tu <span className="cta-highlight">próximo evento</span>?</h2>
          <p className="cta-subtitle">Únete a miles de personas que ya están encontrando y disfrutando eventos con SKYED.</p>
          <Link
            to={destino}
            className="cta-btn"
            title="Crear tu cuenta o iniciar sesión en SKYED"
            onClick={(event) => {
              if (verificando) {
                event.preventDefault();
                setEsperandoVerificacion(true);
              }
            }}
          >
            Comenzar gratis
            <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <path d="M5 12h14M12 5l7 7-7 7" />
            </svg>
          </Link>
        </div>
      </section>

      <PrincipalFooter />
    </PrincipalWrapper>
  );
}