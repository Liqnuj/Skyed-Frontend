import { useState } from 'react';
import type { FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import PrincipalWrapper from '../../components/principal/PrincipalWrapper';
import AuthTopbar from '../../components/principal/AuthTopbar';
import TermsModal from '../../components/shared/TermsModal';
import FondoParticulas from '../../components/principal/FondoParticulas';
import Captcha, { type RespuestaCaptcha } from '../../components/shared/Captcha';
import {
  errorContrasena,
  errorCorreo,
  errorFechaNacimiento,
  errorNombrePersona,
  errorTelefono,
  normalizarCorreo,
} from '../../utils/validaciones';
import '../../styles/principal/registro.css';

/**
 * Registro de usuarios. Tarjeta centrada sobre un fondo animado de partículas
 * (el mismo del inicio de sesión), en dos pasos (tus datos / tu cuenta) y con
 * los campos agrupados por tema para que sea fácil de llenar.
 */

/** Ejemplo y ayuda del número según el tipo de documento (para evitar errores al digitarlo). */
const DOCUMENTOS: Record<string, { etiqueta: string; ejemplo: string; ayuda: string }> = {
  cedula_ciudadania: { etiqueta: 'Cédula de ciudadanía', ejemplo: 'Ej. 1057584321', ayuda: 'Solo números, sin puntos ni espacios. Ej: 1057584321' },
  tarjeta_identidad: { etiqueta: 'Tarjeta de identidad', ejemplo: 'Ej. 1052456123', ayuda: 'Solo números, sin puntos ni espacios. Ej: 1052456123' },
  cedula_extranjeria: { etiqueta: 'Cédula de extranjería', ejemplo: 'Ej. 1234567', ayuda: 'Solo números, tal como aparece en tu cédula. Ej: 1234567' },
  pasaporte: { etiqueta: 'Pasaporte', ejemplo: 'Ej. AB123456', ayuda: '2 letras seguidas de 6 o 7 números. Ej: AB123456' },
};

const PASOS = [
  { titulo: 'Tus datos', descripcion: 'Identificación y contacto' },
  { titulo: 'Tu cuenta', descripcion: 'Correo y contraseña' },
] as const;

type Falla = [mensaje: string, campo: string];

export default function RegisterPage() {
  const { register } = useAuth();
  const navigate = useNavigate();

  const maxDate = new Date();
  maxDate.setFullYear(maxDate.getFullYear() - 10);
  const maxDateString = maxDate.toISOString().split('T')[0];

  const soloNombre = (val: string) =>
    val.replace(/[^a-zA-ZáéíóúÁÉÍÓÚñÑ\s]/g, '').replace(/(?:^|\s)\S/g, (c) => c.toUpperCase());
  const limpiarDocumento = (valor: string, tipo: string) =>
    tipo === 'pasaporte'
      ? valor.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 9)
      : valor.replace(/[^0-9]/g, '').slice(0, 12);

  const [paso, setPaso] = useState(0);
  const [tipoDocumento, setTipoDocumento] = useState('');
  const [documento, setDocumento] = useState('');
  const [nombre, setNombre] = useState('');
  const [apellido, setApellido] = useState('');
  const [email, setEmail] = useState('');
  const [telefono, setTelefono] = useState('');
  const [fechaNac, setFechaNac] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);

  const [terms, setTerms] = useState(false);
  const [termsOpen, setTermsOpen] = useState(false);
  const [error, setError] = useState('');
  const [invalidField, setInvalidField] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [loading, setLoading] = useState(false);
  const [captcha, setCaptcha] = useState<RespuestaCaptcha | null>(null);
  // Cada imagen sirve una sola vez: si el registro falla se pide otra.
  const [intentoCaptcha, setIntentoCaptcha] = useState(0);

  // Seguridad de la contraseña (25 % por cada requisito).
  const requisitos = [
    { ok: password.length >= 8, texto: '8+ caracteres' },
    { ok: /[A-Z]/.test(password), texto: 'Mayúscula' },
    { ok: /[a-z]/.test(password), texto: 'Minúscula' },
    { ok: /[0-9]/.test(password), texto: 'Número' },
  ];
  const fuerza = password ? requisitos.filter((r) => r.ok).length * 25 : 0;
  const colorFuerza = fuerza <= 25 ? '#ef4444' : fuerza <= 50 ? '#f97316' : fuerza <= 75 ? '#eab308' : '#22c55e';
  const noCoincide = confirm.length > 0 && password !== confirm;
  const doc = DOCUMENTOS[tipoDocumento];

  const marcar = (id: string) => (invalidField === id ? 'invalid' : undefined);
  const limpiar = (id: string) => setInvalidField((actual) => (actual === id ? '' : actual));

  function mostrarFalla([mensaje, campo]: Falla) {
    setError(mensaje);
    setInvalidField(campo);
    window.setTimeout(() => setError(''), 4500);
    window.requestAnimationFrame(() => {
      const el = document.getElementById(campo);
      el?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      el?.focus({ preventScroll: true });
    });
  }

  function validarPaso1(): Falla | null {
    if (!tipoDocumento) return ['Tipo de documento: selecciona una opción.', 'tipoDocumento'];
    if (!documento) return ['Número de documento: escribe tu número.', 'documento'];
    if (tipoDocumento === 'pasaporte' && !/^[A-Z]{2}\d{6,7}$/.test(documento)) {
      return ['Número de pasaporte: escribe 2 letras seguidas de 6 o 7 números (Ej: AB123456).', 'documento'];
    }
    if (tipoDocumento !== 'pasaporte' && (documento.length < 5 || documento.length > 12)) {
      return ['Número de documento: debe tener entre 5 y 12 dígitos.', 'documento'];
    }
    const eNombre = errorNombrePersona(nombre, 'nombre');
    if (eNombre) return [`Nombre: ${eNombre}`, 'nombre'];
    const eApellido = errorNombrePersona(apellido, 'apellido');
    if (eApellido) return [`Apellido: ${eApellido}`, 'apellido'];
    const eFecha = errorFechaNacimiento(fechaNac);
    if (eFecha) return [`Fecha de nacimiento: ${eFecha}`, 'fechaNac'];
    if (!telefono) return ['Teléfono: ingresa tu número de teléfono.', 'telefono'];
    const eTel = errorTelefono(telefono);
    if (eTel) return [`Teléfono: ${eTel}`, 'telefono'];
    return null;
  }

  function validarPaso2(): Falla | null {
    const eCorreo = errorCorreo(email);
    if (eCorreo) return [`Correo electrónico: ${eCorreo}`, 'email'];
    if (!password) return ['Contraseña: escribe una contraseña.', 'password'];
    const eClave = errorContrasena(password);
    if (eClave) return [`Contraseña: ${eClave}`, 'password'];
    if (!confirm) return ['Confirmar contraseña: vuelve a escribir tu contraseña.', 'password-confirm'];
    if (password !== confirm) return ['Confirmar contraseña: no coincide con la contraseña.', 'password-confirm'];
    if (!terms) return ['Términos y condiciones: debes aceptar para crear tu cuenta.', 'terms'];
    if (!captcha || captcha.respuesta.length < 5) return ['Código de verificación: escribe los 5 caracteres de la imagen.', 'captcha-response'];
    return null;
  }

  function siguiente() {
    const falla = validarPaso1();
    if (falla) { mostrarFalla(falla); return; }
    setError('');
    setInvalidField('');
    setPaso(1);
  }

  /** Campo del paso 1 que menciona un error del servidor (para volver a ese paso). */
  const CAMPOS_PASO_1 = ['tipoDocumento', 'documento', 'nombre', 'apellido', 'fechaNac', 'telefono'];

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (paso === 0) { siguiente(); return; }
    setError('');
    setSuccessMsg('');
    setInvalidField('');

    const falla = validarPaso1();
    if (falla) { setPaso(0); mostrarFalla(falla); return; }
    const falla2 = validarPaso2();
    if (falla2) { mostrarFalla(falla2); return; }

    setLoading(true);
    try {
      await register({
        tipo_documento_u: tipoDocumento,
        documento_u: documento,
        nombre_u: nombre,
        apellido_u: apellido,
        telefono_u: telefono,
        correo_u: normalizarCorreo(email),
        fecha_nacimiento_u: fechaNac,
        contrasena_u: password,
        contrasena_u_confirmation: confirm,
        acepta_terminos: terms,
        acepta_privacidad: terms,
        captcha_id: captcha!.id,
        captcha: captcha!.respuesta,
      });

      setSuccessMsg('¡Registro exitoso! Bienvenido a SKYED.');
      // El registro ya deja la sesión iniciada (AuthContext guarda el token).
      window.setTimeout(() => navigate('/', { replace: true }), 2500);
    } catch (err) {
      const mensaje = err instanceof Error ? err.message : 'No se pudo crear la cuenta.';
      const m = mensaje.toLocaleLowerCase();
      const campo = m.includes('captcha') || m.includes('verificación') ? 'captcha-response'
        : m.includes('correo') || m.includes('email') ? 'email'
        : m.includes('documento') || m.includes('pasaporte') ? 'documento'
        : m.includes('teléfono') || m.includes('telefono') ? 'telefono'
        : m.includes('nacimiento') || m.includes('fecha') ? 'fechaNac'
        : m.includes('contraseña') || m.includes('password') ? 'password'
        : m.includes('apellido') ? 'apellido'
        : m.includes('nombre') ? 'nombre'
        : m.includes('términos') || m.includes('terminos') ? 'terms'
        : '';
      if (CAMPOS_PASO_1.includes(campo)) setPaso(0);
      if (campo) mostrarFalla([mensaje, campo]);
      else { setError(mensaje); window.setTimeout(() => setError(''), 4500); }
      setIntentoCaptcha((n) => n + 1);
    }
    setLoading(false);
  }

  return (
    <PrincipalWrapper>
      <AuthTopbar />

      <div className="reg reg--particulas" id="main">
        {/* Fondo animado de partículas (el mismo del inicio de sesión) */}
        <FondoParticulas />

        <main className="reg-card">
          {/* ---------- Cabecera ---------- */}
          <header className="reg-cabecera">
            <img className="reg-logo" src="/assets/principal/icon1.png" alt="" aria-hidden="true" />
            <h1>Crea tu cuenta en SKYED</h1>
            <p>Una sola cuenta para inscribirte a eventos deportivos y cotizar tus eventos sociales.</p>
          </header>

          {/* ---------- Progreso ---------- */}
          <ol className="reg-pasos" aria-label={`Paso ${paso + 1} de ${PASOS.length}`}>
            {PASOS.map((p, i) => (
              <li
                key={p.titulo}
                className={`reg-paso-item${i === paso ? ' activo' : ''}${i < paso ? ' hecho' : ''}`}
                aria-current={i === paso ? 'step' : undefined}
              >
                <span className="reg-paso-num">{i < paso ? <i className="ti ti-check" aria-hidden="true" /> : i + 1}</span>
                <span className="reg-paso-texto">
                  <strong>{p.titulo}</strong>
                  <small>{p.descripcion}</small>
                </span>
              </li>
            ))}
          </ol>
          <div className="reg-progreso" aria-hidden="true"><span style={{ width: paso === 0 ? '50%' : '100%' }} /></div>

          <form onSubmit={submit} noValidate>
            {/* ===== Paso 1: Tus datos ===== */}
            <div className="reg-paso" hidden={paso !== 0}>
              <fieldset className="reg-grupo">
                <legend><i className="ti ti-id" aria-hidden="true" /> Identificación</legend>
                <div className="reg-fila">
                  <div className="reg-campo">
                    <label htmlFor="tipoDocumento">Tipo de documento <span className="req">*</span></label>
                    <div className="reg-control">
                      <i className="ti ti-file-text" aria-hidden="true" />
                      <select
                        id="tipoDocumento"
                        className="form-select"
                        data-state={marcar('tipoDocumento')}
                        aria-invalid={invalidField === 'tipoDocumento' || undefined}
                        value={tipoDocumento}
                        onChange={(e) => {
                          const tipo = e.target.value;
                          setTipoDocumento(tipo);
                          setDocumento((actual) => limpiarDocumento(actual, tipo));
                          limpiar('tipoDocumento');
                          limpiar('documento');
                        }}
                      >
                        <option value="">Selecciona el tipo</option>
                        {Object.entries(DOCUMENTOS).map(([valor, d]) => <option key={valor} value={valor}>{d.etiqueta}</option>)}
                      </select>
                    </div>
                  </div>
                  <div className="reg-campo">
                    <label htmlFor="documento">Número de documento <span className="req">*</span></label>
                    <div className="reg-control">
                      <i className="ti ti-hash" aria-hidden="true" />
                      <input
                        type="text"
                        id="documento"
                        className="form-input"
                        data-state={marcar('documento')}
                        aria-invalid={invalidField === 'documento' || undefined}
                        aria-describedby="documento-ayuda"
                        placeholder={doc ? doc.ejemplo : 'Primero elige el tipo'}
                        inputMode={tipoDocumento === 'pasaporte' ? 'text' : 'numeric'}
                        autoCapitalize="characters"
                        maxLength={tipoDocumento === 'pasaporte' ? 9 : 12}
                        disabled={!tipoDocumento}
                        value={documento}
                        onChange={(e) => { setDocumento(limpiarDocumento(e.target.value, tipoDocumento)); limpiar('documento'); }}
                      />
                    </div>
                  </div>
                </div>
                <p className="reg-nota" id="documento-ayuda">
                  <i className="ti ti-info-circle" aria-hidden="true" />
                  <span>
                    {doc ? doc.ayuda : 'Escríbelo tal como aparece en tu documento, sin puntos ni espacios. Ej: 1057584321'}
                    <strong> Después no podrás cambiarlo desde tu perfil.</strong>
                  </span>
                </p>
              </fieldset>

              <fieldset className="reg-grupo">
                <legend><i className="ti ti-user" aria-hidden="true" /> Datos personales</legend>
                <div className="reg-fila">
                  <div className="reg-campo">
                    <label htmlFor="nombre">Nombre <span className="req">*</span></label>
                    <div className="reg-control">
                      <i className="ti ti-user" aria-hidden="true" />
                      <input type="text" id="nombre" className="form-input" data-state={marcar('nombre')} aria-invalid={invalidField === 'nombre' || undefined}
                        placeholder="Ej. Laura" maxLength={50} autoComplete="given-name" value={nombre}
                        onChange={(e) => { setNombre(soloNombre(e.target.value)); limpiar('nombre'); }} />
                    </div>
                  </div>
                  <div className="reg-campo">
                    <label htmlFor="apellido">Apellido <span className="req">*</span></label>
                    <div className="reg-control">
                      <i className="ti ti-user" aria-hidden="true" />
                      <input type="text" id="apellido" className="form-input" data-state={marcar('apellido')} aria-invalid={invalidField === 'apellido' || undefined}
                        placeholder="Ej. Gómez" maxLength={50} autoComplete="family-name" value={apellido}
                        onChange={(e) => { setApellido(soloNombre(e.target.value)); limpiar('apellido'); }} />
                    </div>
                  </div>
                  <div className="reg-campo">
                    <label htmlFor="fechaNac">Fecha de nacimiento <span className="req">*</span></label>
                    <div className="reg-control">
                      <i className="ti ti-cake" aria-hidden="true" />
                      <input type="date" id="fechaNac" className="form-input" data-state={marcar('fechaNac')} aria-invalid={invalidField === 'fechaNac' || undefined}
                        aria-describedby="fechaNac-ayuda" max={maxDateString} value={fechaNac}
                        onChange={(e) => { setFechaNac(e.target.value); limpiar('fechaNac'); }} />
                    </div>
                    <small className="reg-ayuda" id="fechaNac-ayuda">Debes tener al menos 10 años.</small>
                  </div>
                  <div className="reg-campo">
                    <label htmlFor="telefono">Celular <span className="req">*</span></label>
                    <div className="reg-control">
                      <i className="ti ti-phone" aria-hidden="true" />
                      <input type="text" id="telefono" className="form-input" data-state={marcar('telefono')} aria-invalid={invalidField === 'telefono' || undefined}
                        aria-describedby="telefono-ayuda" placeholder="Ej. 3124587410" inputMode="numeric" maxLength={15} autoComplete="tel" value={telefono}
                        onChange={(e) => { setTelefono(e.target.value.replace(/[^0-9]/g, '')); limpiar('telefono'); }} />
                    </div>
                    <small className="reg-ayuda" id="telefono-ayuda">Solo números, de 7 a 15.</small>
                  </div>
                </div>
              </fieldset>

              <button title="Continuar al siguiente paso" type="submit" className="reg-boton">
                Continuar <i className="ti ti-arrow-right" aria-hidden="true" />
              </button>
            </div>

            {/* ===== Paso 2: Tu cuenta ===== */}
            <div className="reg-paso" hidden={paso !== 1}>
              <fieldset className="reg-grupo">
                <legend><i className="ti ti-lock" aria-hidden="true" /> Datos de acceso</legend>
                <div className="reg-campo">
                  <label htmlFor="email">Correo electrónico <span className="req">*</span></label>
                  <div className="reg-control">
                    <i className="ti ti-mail" aria-hidden="true" />
                    <input type="email" id="email" className="form-input" data-state={marcar('email')} aria-invalid={invalidField === 'email' || undefined}
                      placeholder="nombre@correo.com" autoComplete="email" maxLength={80} value={email}
                      onChange={(e) => { setEmail(e.target.value); limpiar('email'); }} />
                  </div>
                </div>

                <div className="reg-fila">
                  <div className="reg-campo">
                    <label htmlFor="password">Contraseña <span className="req">*</span></label>
                    <div className="reg-control reg-control--clave">
                      <i className="ti ti-key" aria-hidden="true" />
                      <input type={showPass ? 'text' : 'password'} id="password" className="form-input" data-state={marcar('password')}
                        aria-invalid={invalidField === 'password' || undefined} placeholder="••••••••" autoComplete="new-password" maxLength={50}
                        value={password} onChange={(e) => { setPassword(e.target.value); limpiar('password'); }} />
                      <button type="button" className="reg-ojo" title={showPass ? 'Ocultar contraseña' : 'Mostrar contraseña'}
                        aria-label={showPass ? 'Ocultar contraseña' : 'Mostrar contraseña'} onClick={() => setShowPass((s) => !s)}>
                        <i className={`ti ${showPass ? 'ti-eye-off' : 'ti-eye'}`} aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                  <div className="reg-campo">
                    <label htmlFor="password-confirm">Confirmar contraseña <span className="req">*</span></label>
                    <div className="reg-control reg-control--clave">
                      <i className="ti ti-key" aria-hidden="true" />
                      <input type={showConfirm ? 'text' : 'password'} id="password-confirm" className="form-input" data-state={noCoincide ? 'invalid' : marcar('password-confirm')}
                        aria-invalid={noCoincide || invalidField === 'password-confirm' || undefined} placeholder="••••••••" autoComplete="new-password" maxLength={50}
                        value={confirm} onChange={(e) => { setConfirm(e.target.value); limpiar('password-confirm'); }} />
                      <button type="button" className="reg-ojo" title={showConfirm ? 'Ocultar contraseña' : 'Mostrar contraseña'}
                        aria-label={showConfirm ? 'Ocultar contraseña' : 'Mostrar contraseña'} onClick={() => setShowConfirm((s) => !s)}>
                        <i className={`ti ${showConfirm ? 'ti-eye-off' : 'ti-eye'}`} aria-hidden="true" />
                      </button>
                    </div>
                    {noCoincide && <small className="reg-ayuda reg-ayuda-error">Las contraseñas no coinciden.</small>}
                  </div>
                </div>

                <div className="reg-fuerza" aria-live="polite">
                  <div className="reg-fuerza-barra"><span style={{ width: `${fuerza}%`, background: colorFuerza }} /></div>
                  <ul>
                    {requisitos.map((r) => (
                      <li key={r.texto} className={r.ok ? 'ok' : ''}>
                        <i className={`ti ${r.ok ? 'ti-circle-check' : 'ti-circle'}`} aria-hidden="true" /> {r.texto}
                      </li>
                    ))}
                  </ul>
                </div>
              </fieldset>

              <fieldset className="reg-grupo">
                <legend><i className="ti ti-shield-check" aria-hidden="true" /> Verificación</legend>
                <div className="reg-terminos">
                  <input type="checkbox" id="terms" className={invalidField === 'terms' ? 'invalid' : undefined}
                    aria-invalid={invalidField === 'terms' || undefined} checked={terms}
                    onChange={(e) => { setTerms(e.target.checked); limpiar('terms'); }} />
                  <label htmlFor="terms">
                    Acepto los{' '}
                    <button title="Leer los términos y condiciones" type="button" className="link-terminos" onClick={() => setTermsOpen(true)}>términos y condiciones</button>
                    {' '}y la{' '}
                    <button title="Leer la política de privacidad" type="button" className="link-terminos" onClick={() => setTermsOpen(true)}>política de privacidad</button>
                    <span className="req">*</span>
                  </label>
                </div>

                <Captcha
                  key={intentoCaptcha}
                  onCambio={setCaptcha}
                  onEntrada={() => limpiar('captcha-response')}
                  invalido={invalidField === 'captcha-response'}
                />
              </fieldset>

              <div className="reg-acciones">
                <button title="Volver a tus datos" type="button" className="reg-boton reg-boton-secundario" onClick={() => setPaso(0)} disabled={loading}>
                  <i className="ti ti-arrow-left" aria-hidden="true" /> Atrás
                </button>
                <button title={loading ? 'Creando cuenta…' : 'Crear tu cuenta en SKYED'} type="submit" className="reg-boton" disabled={loading}>
                  {loading ? 'Creando cuenta…' : <>Crear mi cuenta <i className="ti ti-user-check" aria-hidden="true" /></>}
                </button>
              </div>
            </div>
          </form>

          <p className="reg-pie">
            ¿Ya tienes cuenta?{' '}
            <Link title="Ir a iniciar sesión" to="/login" className="link-accent">Inicia sesión</Link>
          </p>
        </main>
      </div>

      <TermsModal
        isOpen={termsOpen}
        onClose={() => setTermsOpen(false)}
        onAccept={() => { setTerms(true); setTermsOpen(false); }}
        variant="principal"
      />

      {/* Avisos de éxito y error */}
      {(successMsg || error) && (
        <div className="reg-avisos" role="alert">
          {successMsg && (
            <div className="reg-aviso reg-aviso-ok">
              <i className="ti ti-circle-check" aria-hidden="true" /> {successMsg}
              <span className="reg-aviso-barra" style={{ animationDuration: '2.5s' }} />
            </div>
          )}
          {error && (
            <div className="reg-aviso reg-aviso-error">
              <i className="ti ti-alert-triangle" aria-hidden="true" /> {error}
              <span className="reg-aviso-barra" style={{ animationDuration: '4.5s' }} />
            </div>
          )}
        </div>
      )}
    </PrincipalWrapper>
  );
}
