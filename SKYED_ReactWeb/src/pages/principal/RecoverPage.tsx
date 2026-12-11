import { useState, useRef, type FormEvent, type ChangeEvent, type KeyboardEvent, type ClipboardEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { apiFetch } from '../../services/api';
import PrincipalWrapper from '../../components/principal/PrincipalWrapper';
import AuthTopbar from '../../components/principal/AuthTopbar';
import TermsModal from '../../components/shared/TermsModal';
import FondoParticulas from '../../components/principal/FondoParticulas';
import '../../styles/principal/registro.css';

/**
 * Recuperar la contraseña. Mismo diseño del inicio de sesión y el registro
 * (registro.css): tarjeta centrada sobre el fondo de partículas, con los
 * tres pasos visibles: correo → código de 6 dígitos → contraseña nueva.
 */

const PASOS = [
  { titulo: 'Tu correo', icono: 'ti-mail' },
  { titulo: 'Código', icono: 'ti-shield-lock' },
  { titulo: 'Nueva clave', icono: 'ti-key' },
];

const CABECERAS = [
  { icono: 'ti-lock-question', titulo: '¿Olvidaste tu contraseña?', texto: 'Escribe el correo con el que te registraste y te enviaremos un código de 6 dígitos.' },
  { icono: 'ti-mail-opened', titulo: 'Revisa tu correo', texto: 'Escribe el código de 6 dígitos que te enviamos.' },
  { icono: 'ti-key', titulo: 'Crea tu nueva contraseña', texto: 'Elige una contraseña segura que no uses en otras páginas.' },
];

const CODIGO_VACIO = ['', '', '', '', '', ''];

export default function RecoverPage() {
  const navigate = useNavigate();

  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [email, setEmail] = useState('');
  const [code, setCode] = useState(CODIGO_VACIO);
  const [maskedEmail, setMaskedEmail] = useState('');
  /** La recuperación es solo por correo: los pasos 2 y 3 identifican a la persona con él. */
  const identidad = () => ({ correo_u: email.trim().toLowerCase() });

  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const [loading, setLoading] = useState(false);
  const [reenviando, setReenviando] = useState(false);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [termsOpen, setTermsOpen] = useState(false);

  const inputRefs = useRef<(HTMLInputElement | null)[]>([]);

  const mostrarError = (mensaje: string) => {
    setError(mensaje);
    window.setTimeout(() => setError(''), 4000);
  };

  // ===== Fuerza de la contraseña (mismos requisitos del registro) =====
  const requisitos = [
    { texto: 'Mínimo 8 caracteres', ok: password.length >= 8 },
    { texto: 'Una mayúscula', ok: /[A-Z]/.test(password) },
    { texto: 'Una minúscula', ok: /[a-z]/.test(password) },
    { texto: 'Un número', ok: /[0-9]/.test(password) },
  ];
  const cumplidos = requisitos.filter((r) => r.ok).length;
  const colorFuerza = ['#e2e8f0', '#ef4444', '#f97316', '#eab308', '#22c55e'][cumplidos];
  const isPasswordValid = cumplidos === 4;
  const isConfirmDirty = confirmPassword.length > 0;
  const passwordsMatch = password === confirmPassword;
  const showMismatchError = isConfirmDirty && !passwordsMatch;

  function mensajeDeCorreo(err: unknown): string {
    const texto = err instanceof Error ? err.message : 'Error al enviar el código';
    if (['stream_socket_client', 'smtp.gmail.com', 'Connection could not be established', 'Failed to fetch'].some((t) => texto.includes(t))) {
      return 'No hay conexión a internet o el servidor de correos no responde. Por favor, intenta de nuevo.';
    }
    return texto;
  }

  // ===== Paso 1: enviar el código al correo =====
  async function enviarCodigo(correo: string) {
    await apiFetch('/enviar-codigo-recuperacion', {
      method: 'POST',
      body: JSON.stringify({ correo_u: correo }),
    });
  }

  async function handleSendEmail(e: FormEvent) {
    e.preventDefault();
    setError('');

    const correo = email.trim().toLowerCase();
    if (!correo) return mostrarError('Por favor, ingresa tu correo electrónico.');
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(correo)) return mostrarError('Escribe un correo válido, por ejemplo nombre@correo.com.');

    setLoading(true);
    try {
      await enviarCodigo(correo);
      setMaskedEmail(correo);
      setCode(CODIGO_VACIO);
      setStep(2);
      window.requestAnimationFrame(() => inputRefs.current[0]?.focus());
    } catch (err) {
      mostrarError(mensajeDeCorreo(err));
    } finally {
      setLoading(false);
    }
  }

  async function reenviarCodigo() {
    setReenviando(true);
    try {
      await enviarCodigo(identidad().correo_u);
      setCode(CODIGO_VACIO);
      setSuccessMsg('Te enviamos un código nuevo. Revisa también la carpeta de spam.');
      window.setTimeout(() => setSuccessMsg(''), 3500);
      inputRefs.current[0]?.focus();
    } catch (err) {
      mostrarError(mensajeDeCorreo(err));
    } finally {
      setReenviando(false);
    }
  }

  // ===== Paso 2: el código de 6 dígitos =====
  const handleChangeCode = (index: number, value: string) => {
    if (!/^[0-9]?$/.test(value)) return;
    const newCode = [...code];
    newCode[index] = value;
    setCode(newCode);
    if (value && index < 5) inputRefs.current[index + 1]?.focus();
  };

  const handleKeyDown = (index: number, e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Backspace' && !code[index] && index > 0) inputRefs.current[index - 1]?.focus();
    if (e.key === 'ArrowLeft' && index > 0) inputRefs.current[index - 1]?.focus();
    if (e.key === 'ArrowRight' && index < 5) inputRefs.current[index + 1]?.focus();
  };

  /** Pegar el código completo (por ejemplo copiado del correo) llena las 6 casillas. */
  const handlePaste = (e: ClipboardEvent<HTMLInputElement>) => {
    const digitos = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, 6);
    if (!digitos) return;
    e.preventDefault();
    const nuevo = [...CODIGO_VACIO];
    digitos.split('').forEach((d, i) => { nuevo[i] = d; });
    setCode(nuevo);
    inputRefs.current[Math.min(digitos.length, 5)]?.focus();
  };

  async function handleVerifyCode(e: FormEvent) {
    e.preventDefault();
    const fullCode = code.join('');
    if (fullCode.length < 6) return mostrarError('Debes ingresar los 6 dígitos completos.');

    setLoading(true);
    setError('');
    try {
      await apiFetch('/verificar-codigo', {
        method: 'POST',
        body: JSON.stringify({ ...identidad(), token: fullCode }),
      });
      setStep(3);
      window.requestAnimationFrame(() => document.getElementById('password')?.focus());
    } catch (err) {
      mostrarError(err instanceof Error ? err.message : 'El código ingresado es incorrecto');
    } finally {
      setLoading(false);
    }
  }

  // ===== Paso 3: guardar la contraseña nueva =====
  async function handleResetPassword(e: FormEvent) {
    e.preventDefault();
    if (!isPasswordValid) return mostrarError('La contraseña debe cumplir con todos los requisitos de seguridad.');
    if (!passwordsMatch) return mostrarError('Las contraseñas no coinciden.');

    setLoading(true);
    try {
      await apiFetch('/reset-password', {
        method: 'POST',
        body: JSON.stringify({
          ...identidad(),
          token: code.join(''),
          contrasena_u: password,
          contrasena_u_confirmation: confirmPassword,
        }),
      });

      setSuccessMsg('¡Contraseña actualizada con éxito! Redirigiendo...');
      window.setTimeout(() => {
        setCode(CODIGO_VACIO);
        setPassword('');
        setConfirmPassword('');
        navigate('/login');
      }, 2500);
    } catch (err) {
      const errMsg = err instanceof Error ? err.message : 'Error al restablecer la contraseña';
      setError(errMsg);
      const bajo = errMsg.toLowerCase();
      if (bajo.includes('expir') || bajo.includes('incorrecto') || bajo.includes('inválido')) {
        // El código ya no sirve: se vuelve a empezar desde el correo.
        window.setTimeout(() => {
          setError('');
          setCode(CODIGO_VACIO);
          setPassword('');
          setConfirmPassword('');
          setStep(1);
        }, 3500);
      } else {
        window.setTimeout(() => setError(''), 4000);
      }
    } finally {
      setLoading(false);
    }
  }

  const cabecera = CABECERAS[step - 1];

  return (
    <PrincipalWrapper>
      <AuthTopbar />

      <div className="reg reg--login reg--particulas" id="main">
        <FondoParticulas />

        <main className="reg-card reg-card--login reg-card--recuperar">
          <header className="reg-cabecera">
            <span className="reg-icono-paso" aria-hidden="true"><i className={`ti ${cabecera.icono}`} /></span>
            <h1>{cabecera.titulo}</h1>
            <p>{cabecera.texto}</p>
          </header>

          <ol className="reg-pasos reg-pasos--tres" aria-label={`Paso ${step} de ${PASOS.length}`}>
            {PASOS.map((p, i) => (
              <li
                key={p.titulo}
                className={`reg-paso-item${i + 1 === step ? ' activo' : ''}${i + 1 < step ? ' hecho' : ''}`}
                aria-current={i + 1 === step ? 'step' : undefined}
              >
                <span className="reg-paso-num">{i + 1 < step ? <i className="ti ti-check" aria-hidden="true" /> : i + 1}</span>
                <span className="reg-paso-texto"><strong>{p.titulo}</strong></span>
              </li>
            ))}
          </ol>
          <div className="reg-progreso" aria-hidden="true"><span style={{ width: `${(step / 3) * 100}%` }} /></div>

          {step === 1 && (
            <form onSubmit={handleSendEmail} noValidate>
              <div className="reg-campo">
                <label htmlFor="email">Correo electrónico <span className="req">*</span></label>
                <div className="reg-control">
                  <i className="ti ti-mail" aria-hidden="true" />
                  <input
                    type="email" id="email" className="form-input" placeholder="nombre@correo.com"
                    autoComplete="email" maxLength={80} value={email}
                    onChange={(e) => setEmail(e.target.value)}
                  />
                </div>
              </div>

              <button title={loading ? 'Enviando código…' : 'Enviar el código de verificación a tu correo'} type="submit" className="reg-boton" disabled={loading}>
                {loading ? 'Enviando código…' : <>Enviar código <i className="ti ti-send" aria-hidden="true" /></>}
              </button>
            </form>
          )}

          {step === 2 && (
            <form onSubmit={handleVerifyCode} noValidate>
              <p className="reg-correo-enviado">
                <i className="ti ti-mail-check" aria-hidden="true" /> Lo enviamos a <strong>{maskedEmail}</strong>
              </p>

              <div className="reg-campo">
                <label htmlFor="codigo-0">Código de 6 dígitos <span className="req">*</span></label>
                <div className="reg-codigo" role="group" aria-label="Código de verificación">
                  {code.map((digit, index) => (
                    <input
                      key={index}
                      id={`codigo-${index}`}
                      ref={(el: HTMLInputElement | null) => { inputRefs.current[index] = el; }}
                      type="text"
                      inputMode="numeric"
                      autoComplete={index === 0 ? 'one-time-code' : 'off'}
                      maxLength={1}
                      value={digit}
                      aria-label={`Dígito ${index + 1}`}
                      onChange={(e: ChangeEvent<HTMLInputElement>) => handleChangeCode(index, e.target.value)}
                      onKeyDown={(e: KeyboardEvent<HTMLInputElement>) => handleKeyDown(index, e)}
                      onPaste={handlePaste}
                      onFocus={(e) => e.target.select()}
                      className={`form-input reg-codigo-casilla${digit ? ' lleno' : ''}`}
                    />
                  ))}
                </div>
                <p className="reg-ayuda">Puedes pegar el código completo. Si no lo ves, revisa la carpeta de spam.</p>
              </div>

              <button title={loading ? 'Verificando…' : 'Verificar el código ingresado'} type="submit" className="reg-boton" disabled={loading}>
                {loading ? 'Verificando…' : <>Verificar código <i className="ti ti-arrow-right" aria-hidden="true" /></>}
              </button>

              <div className="reg-recuperar-acciones">
                <button type="button" className="reg-enlace" onClick={() => setStep(1)}>
                  <i className="ti ti-pencil" aria-hidden="true" /> Cambiar correo
                </button>
                <button type="button" className="reg-enlace" onClick={reenviarCodigo} disabled={reenviando}>
                  <i className="ti ti-refresh" aria-hidden="true" /> {reenviando ? 'Reenviando…' : 'Reenviar código'}
                </button>
              </div>
            </form>
          )}

          {step === 3 && (
            <form onSubmit={handleResetPassword} noValidate>
              <div className="reg-campo">
                <label htmlFor="password">Nueva contraseña <span className="req">*</span></label>
                <div className="reg-control reg-control--clave">
                  <i className="ti ti-lock" aria-hidden="true" />
                  <input
                    type={showPassword ? 'text' : 'password'} id="password" className="form-input" placeholder="••••••••"
                    autoComplete="new-password" maxLength={50} value={password}
                    data-state={password && !isPasswordValid ? 'invalid' : undefined}
                    onChange={(e) => setPassword(e.target.value)}
                  />
                  <button type="button" className="reg-ojo" title={showPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'}
                    aria-label={showPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'} onClick={() => setShowPassword((v) => !v)}>
                    <i className={`ti ${showPassword ? 'ti-eye-off' : 'ti-eye'}`} aria-hidden="true" />
                  </button>
                </div>
                <div className="reg-fuerza" aria-live="polite">
                  <div className="reg-fuerza-barra"><span style={{ width: `${cumplidos * 25}%`, background: colorFuerza }} /></div>
                  <ul>
                    {requisitos.map((r) => (
                      <li key={r.texto} className={r.ok ? 'ok' : ''}>
                        <i className={`ti ${r.ok ? 'ti-circle-check' : 'ti-circle'}`} aria-hidden="true" /> {r.texto}
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              <div className="reg-campo">
                <label htmlFor="confirmPassword">Confirmar contraseña <span className="req">*</span></label>
                <div className="reg-control reg-control--clave">
                  <i className="ti ti-lock-check" aria-hidden="true" />
                  <input
                    type={showConfirmPassword ? 'text' : 'password'} id="confirmPassword" className="form-input" placeholder="••••••••"
                    autoComplete="new-password" maxLength={50} value={confirmPassword}
                    data-state={showMismatchError ? 'invalid' : undefined}
                    aria-invalid={showMismatchError || undefined}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                  />
                  <button type="button" className="reg-ojo" title={showConfirmPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'}
                    aria-label={showConfirmPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'} onClick={() => setShowConfirmPassword((v) => !v)}>
                    <i className={`ti ${showConfirmPassword ? 'ti-eye-off' : 'ti-eye'}`} aria-hidden="true" />
                  </button>
                </div>
                {showMismatchError && <p className="reg-ayuda reg-ayuda-error">Las contraseñas no coinciden.</p>}
                {isConfirmDirty && passwordsMatch && isPasswordValid && (
                  <p className="reg-ayuda reg-ayuda-ok"><i className="ti ti-circle-check" aria-hidden="true" /> Las contraseñas coinciden.</p>
                )}
              </div>

              <button title={loading ? 'Guardando…' : 'Guardar la nueva contraseña'} type="submit" className="reg-boton" disabled={loading}>
                {loading ? 'Guardando…' : <>Guardar contraseña <i className="ti ti-check" aria-hidden="true" /></>}
              </button>
            </form>
          )}

          <div className="reg-pie reg-pie--login">
            <p>
              ¿Ya la recordaste?{' '}
              <Link title="Volver a iniciar sesión" to="/login" className="link-accent">Inicia sesión</Link>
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

      {(error || successMsg) && (
        <div className="reg-avisos" role="alert">
          <div className={`reg-aviso ${error ? 'reg-aviso-error' : 'reg-aviso-ok'}`}>
            <i className={`ti ${error ? 'ti-alert-triangle' : 'ti-circle-check'}`} aria-hidden="true" /> {error || successMsg}
            <span className="reg-aviso-barra" style={{ animationDuration: error ? '4s' : '2.5s' }} />
          </div>
        </div>
      )}
    </PrincipalWrapper>
  );
}
