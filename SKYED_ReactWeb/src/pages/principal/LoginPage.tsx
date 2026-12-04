import { useState, type FormEvent } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import PrincipalWrapper from '../../components/principal/PrincipalWrapper';
import AuthTopbar from '../../components/principal/AuthTopbar';
import TermsModal from '../../components/shared/TermsModal';
import FondoParticulas from '../../components/principal/FondoParticulas';
import { errorCorreo } from '../../utils/validaciones';
import '../../styles/principal/registro.css';

/**
 * Inicio de sesión. Usa el mismo diseño del registro (registro.css): tarjeta
 * centrada, pero con un fondo animado de partículas en lugar de las fotos.
 */

const CLAVE_RECORDADO = 'skyed_identificacion_recordada';

function leerRecordado(): string {
  try { return localStorage.getItem(CLAVE_RECORDADO) ?? ''; } catch { return ''; }
}

function guardarRecordado(valor: string | null) {
  try {
    if (valor) localStorage.setItem(CLAVE_RECORDADO, valor);
    else localStorage.removeItem(CLAVE_RECORDADO);
  } catch {}
}

export default function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [termsOpen, setTermsOpen] = useState(false);

  const valorRecordado = leerRecordado();
  const [identificacion, setIdentificacion] = useState(valorRecordado);
  const [password, setPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [remember, setRemember] = useState(Boolean(valorRecordado));
  
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [invalidFields, setInvalidFields] = useState<string[]>([]);
  const [successMsg, setSuccessMsg] = useState('');
  
  const from = (location.state as { from?: string } | null)?.from || '/';

  const focusInvalidFields = (ids: string[]) => {
    setInvalidFields(ids);
    window.requestAnimationFrame(() => {
      const field = document.getElementById(ids[0]);
      field?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      field?.focus({ preventScroll: true });
    });
  };
  const clearInvalidField = (id: string) => {
    setInvalidFields((actual) => actual.filter((field) => field !== id));
  };

  async function submit(e: FormEvent) {
    e.preventDefault();

    const identificacionLimpia = identificacion.trim();
    if (!identificacionLimpia) {
      setError('Correo o documento: ingresa tu correo electrónico o número de documento.');
      focusInvalidFields(['identificacion']);
      setTimeout(() => setError(''), 4000); return;
    }

    const esPasaporte = /^[A-Z]{2}\d{6,7}$/i.test(identificacionLimpia);
    const esDocumentoNumerico = /^\d{5,12}$/.test(identificacionLimpia);
    const errorIdentificacion = identificacionLimpia.includes('@') || (!esPasaporte && !/^\d+$/.test(identificacionLimpia))
      ? errorCorreo(identificacionLimpia)
      : esPasaporte || esDocumentoNumerico
        ? null
        : 'El documento debe tener entre 5 y 12 dígitos, o ser un pasaporte con 2 letras seguidas de 6 o 7 números.';
    if (errorIdentificacion) {
      setError(`Correo o documento: ${errorIdentificacion}`);
      focusInvalidFields(['identificacion']);
      setTimeout(() => setError(''), 4000); return;
    }

    if (!password) {
      setError('Contraseña: ingresa tu contraseña.');
      focusInvalidFields(['password']);
      setTimeout(() => setError(''), 4000); return;
    }

    setError('');
    setInvalidFields([]);
    setLoading(true);

    try {
      // Pasamos los dos campos al AuthContext
      const loggedUser = await login(identificacionLimpia, password);

      guardarRecordado(remember ? identificacionLimpia : null);

      setSuccessMsg('¡Inicio de sesión exitoso! Redirigiendo...');
      const queryParams = new URLSearchParams(location.search);
      const redirectUrl = queryParams.get('redirect');
      const finalDestination = loggedUser.roles.includes('asistente')
        ? `/${loggedUser.moduloAsistente ?? 'deportivo'}/admin`
        : loggedUser.roles.some((role) => role === 'adminSocial' || role === 'adminDeportivo')
          ? '/admin'
          : redirectUrl || from;

      // Redirige mientras la animación muestra "¡Hola, …!"; al desvanecerse
      // ya se ve la página de destino (ver TransicionSesion).
      setTimeout(() => {
        navigate(finalDestination, { replace: true });
      }, 550);

    } catch (err) {
      const errMsg = err instanceof Error ? err.message : 'Error al iniciar sesión';
      if (errMsg.includes('Failed to fetch') || errMsg.includes('NetworkError')) {
        setError('No hay conexión a internet. Por favor, intenta de nuevo.');
      } else if (/(credencial|incorrect|inválid|invalido|no válido|unauthenticated)/i.test(errMsg)) {
        setError('Correo o documento / contraseña: verifica que ambos campos sean correctos.');
        focusInvalidFields(['identificacion', 'password']);
      } else {
        setError(errMsg);
      }
      setTimeout(() => setError(''), 4000);
    } finally {
      setLoading(false);
    }
  }

  const campoInvalido = (id: string) => invalidFields.includes(id);

  return (
    <PrincipalWrapper>
      <AuthTopbar />

      <div className="reg reg--login reg--particulas" id="main">
        {/* Fondo animado de partículas (suave, en modo claro y oscuro) */}
        <FondoParticulas />

        <main className="reg-card reg-card--login">
          <header className="reg-cabecera">
            <h1>Bienvenido de vuelta</h1>
            <p>Ingresa para seguir con tus inscripciones y reservas.</p>
            <ul className="reg-mundos" aria-label="Tu cuenta sirve para">
              <li className="reg-mundo reg-mundo--deportivo"><i className="ti ti-bike" aria-hidden="true" /> Deportivo</li>
              <li className="reg-mundo reg-mundo--social"><i className="ti ti-confetti" aria-hidden="true" /> Social</li>
            </ul>
          </header>

          <form onSubmit={submit} noValidate>
            <div className="reg-campo">
              <label htmlFor="identificacion">Correo electrónico o documento <span className="req">*</span></label>
              <div className="reg-control">
                <i className="ti ti-user" aria-hidden="true" />
                <input
                  type="text" id="identificacion" className="form-input" placeholder="nombre@correo.com o tu documento"
                  data-state={campoInvalido('identificacion') ? 'invalid' : undefined}
                  aria-invalid={campoInvalido('identificacion') || undefined}
                  autoComplete="username" maxLength={80} required
                  value={identificacion} onChange={(e) => {
                    setIdentificacion(e.target.value);
                    clearInvalidField('identificacion');
                  }}
                />
              </div>
            </div>

            <div className="reg-campo">
              <label htmlFor="password">Contraseña <span className="req">*</span></label>
              <div className="reg-control reg-control--clave">
                <i className="ti ti-lock" aria-hidden="true" />
                <input
                  type={showPass ? 'text' : 'password'} id="password" className="form-input" placeholder="••••••••"
                  data-state={campoInvalido('password') ? 'invalid' : undefined}
                  aria-invalid={campoInvalido('password') || undefined}
                  autoComplete="current-password" maxLength={50} required
                  value={password} onChange={(e) => {
                    setPassword(e.target.value);
                    clearInvalidField('password');
                  }}
                />
                <button type="button" className="reg-ojo" title={showPass ? 'Ocultar contraseña' : 'Mostrar contraseña'}
                  aria-label={showPass ? 'Ocultar contraseña' : 'Mostrar contraseña'} onClick={() => setShowPass((s) => !s)}>
                  <i className={`ti ${showPass ? 'ti-eye-off' : 'ti-eye'}`} aria-hidden="true" />
                </button>
              </div>
            </div>

            <div className="reg-recordar">
              <label>
                <input type="checkbox" checked={remember} onChange={(e) => setRemember(e.target.checked)} />
                Recordarme
              </label>
              <Link title="Recuperar tu contraseña" to="/recuperar" className="link-accent">¿Olvidaste tu contraseña?</Link>
            </div>

            <button title={loading ? 'Iniciando sesión…' : 'Iniciar sesión'} type="submit" className="reg-boton" disabled={loading}>
              {loading ? 'Iniciando sesión…' : <>Iniciar sesión <i className="ti ti-arrow-right" aria-hidden="true" /></>}
            </button>
          </form>

          <div className="reg-pie reg-pie--login">
            <p>
              ¿No tienes cuenta?{' '}
              <Link title="Crear una cuenta gratis" to="/registro" className="link-accent">Regístrate gratis</Link>
            </p>
            <Link title="Volver a la página de inicio" to="/" className="reg-inicio">
              <i className="ti ti-arrow-left" aria-hidden="true" /> Volver al inicio
            </Link>
          </div>
        </main>
      </div>

      <footer className="footer">
        <span>© 2026 SKYED · Sogamoso, Boyacá, Colombia</span>
        <div className="footer-links">
          <button title="Leer los términos y condiciones" type="button" onClick={() => setTermsOpen(true)}>Términos</button>
          <button title="Leer la política de privacidad" type="button" onClick={() => setTermsOpen(true)}>Privacidad</button>
          <Link to="/ayuda">Centro de ayuda</Link>
        </div>
      </footer>

      <TermsModal isOpen={termsOpen} onClose={() => setTermsOpen(false)} variant="principal" />

      {/* Avisos de éxito y error */}
      {(error || successMsg) && (
        <div className="reg-avisos" role="alert">
          <div className={`reg-aviso ${error ? 'reg-aviso-error' : 'reg-aviso-ok'}`}>
            <i className={`ti ${error ? 'ti-alert-triangle' : 'ti-circle-check'}`} aria-hidden="true" /> {error || successMsg}
            <span className="reg-aviso-barra" style={{ animationDuration: error ? '4s' : '2s' }} />
          </div>
        </div>
      )}
    </PrincipalWrapper>
  );
}
