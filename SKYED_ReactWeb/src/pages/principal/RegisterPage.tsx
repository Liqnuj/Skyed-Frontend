import { useState } from 'react';
import type { FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import PrincipalWrapper from '../../components/principal/PrincipalWrapper';
import AuthTopbar from '../../components/principal/AuthTopbar';
import TermsModal from '../../components/shared/TermsModal';
import Captcha, { type RespuestaCaptcha } from '../../components/shared/Captcha';
import {
  errorContrasena,
  errorCorreo,
  errorFechaNacimiento,
  errorNombrePersona,
  errorTelefono,
  normalizarCorreo,
} from '../../utils/validaciones';

export default function RegisterPage() {
  const { register } = useAuth();
  const navigate = useNavigate();

  const maxDate = new Date();
  maxDate.setFullYear(maxDate.getFullYear() - 10);
  const maxDateString = maxDate.toISOString().split('T')[0];
  const handleNameChange = (val: string, setter: React.Dispatch<React.SetStateAction<string>>) => {
    let filtered = val.replace(/[^a-zA-ZáéíóúÁÉÍÓÚñÑ\s]/g, '');
    filtered = filtered.replace(/(?:^|\s)\S/g, char => char.toUpperCase());
    setter(filtered);
  };
  const handleNumberChange = (val: string, setter: React.Dispatch<React.SetStateAction<string>>) => {
    setter(val.replace(/[^0-9]/g, ''));
  };
  const limpiarDocumento = (valor: string, tipo: string) =>
    tipo === 'pasaporte'
      ? valor.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 9)
      : valor.replace(/[^0-9]/g, '').slice(0, 12);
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

  // Cálculo de seguridad de la contraseña
  let pwdStrength = 0;
  if (password.length > 0) {
    if (password.length >= 8) pwdStrength += 25;
    if (/[A-Z]/.test(password)) pwdStrength += 25;
    if (/[a-z]/.test(password)) pwdStrength += 25;
    if (/[0-9]/.test(password)) pwdStrength += 25;
  }

  // Determinación de colores para que coincida con tus imágenes
  const getBarColor = (score: number) => {
    if (score === 0) return 'transparent';
    if (score <= 25) return '#ef4444'; // Rojo (Débil)
    if (score <= 50) return '#f97316'; // Naranja
    if (score <= 75) return '#eab308'; // Amarillo oscuro / Naranja claro
    return '#22c55e'; // Verde (Fuerte)
  };

  const hasPasswordError = password.length > 0 && pwdStrength < 100;
  const isMismatch = confirm.length > 0 && password !== confirm;

  const focusInvalidField = (id: string) => {
    setInvalidField(id);
    window.requestAnimationFrame(() => {
      const field = document.getElementById(id);
      field?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      field?.focus({ preventScroll: true });
    });
  };
  const clearInvalidField = (id: string) => {
    setInvalidField((actual) => actual === id ? '' : actual);
  };

  async function submit(e: FormEvent) {
      e.preventDefault();
      setError('');
      setSuccessMsg('');
      setInvalidField('');

      const rechazar = (mensaje: string, campo: string) => {
        setError(mensaje);
        focusInvalidField(campo);
        setTimeout(() => setError(''), 4000);
      };

      if (!tipoDocumento) {
        rechazar('Tipo de documento: selecciona una opción.', 'tipoDocumento');
        return;
      }
      if (!documento) {
        rechazar('Número de documento: escribe tu número.', 'documento');
        return;
      }
      if (tipoDocumento === 'pasaporte' && !/^[A-Z]{2}\d{6,7}$/.test(documento)) {
        rechazar('Número de pasaporte: escribe 2 letras seguidas de 6 o 7 números (8 o 9 caracteres).', 'documento');
        return;
      }
      if (tipoDocumento !== 'pasaporte' && (documento.length < 5 || documento.length > 12)) {
        rechazar('Número de documento: debe tener entre 5 y 12 dígitos.', 'documento');
        return;
      }

      const errorNombre = errorNombrePersona(nombre, 'nombre');
      if (errorNombre) {
        rechazar(`Nombre: ${errorNombre}`, 'nombre');
        return;
      }
      const errorApellido = errorNombrePersona(apellido, 'apellido');
      if (errorApellido) {
        rechazar(`Apellido: ${errorApellido}`, 'apellido');
        return;
      }

      const errorEmail = errorCorreo(email);
      if (errorEmail) {
        rechazar(`Correo electrónico: ${errorEmail}`, 'email');
        return;
      }
      if (!telefono) {
        rechazar('Teléfono: ingresa tu número de teléfono.', 'telefono');
        return;
      }
      const errorTelefonoRegistro = errorTelefono(telefono);
      if (errorTelefonoRegistro) {
        rechazar(`Teléfono: ${errorTelefonoRegistro}`, 'telefono');
        return;
      }

      const errorFecha = errorFechaNacimiento(fechaNac);
      if (errorFecha) {
        rechazar(`Fecha de nacimiento: ${errorFecha}`, 'fechaNac');
        return;
      }
      if (!password) {
        rechazar('Contraseña: escribe una contraseña.', 'password');
        return;
      }
      const errorClave = errorContrasena(password);
      if (errorClave) {
        rechazar(`Contraseña: ${errorClave}`, 'password');
        return;
      }
      if (!confirm) {
        rechazar('Confirmar contraseña: vuelve a escribir tu contraseña.', 'password-confirm');
        return;
      }
      if (password !== confirm) {
        rechazar('Confirmar contraseña: no coincide con la contraseña.', 'password-confirm');
        return;
      }
      if (!terms) {
        rechazar('Términos y condiciones: debes aceptar para crear tu cuenta.', 'terms');
        return;
      }
      if (!captcha || captcha.respuesta.length < 5) {
        rechazar('Código de verificación: escribe los 5 caracteres de la imagen.', 'captcha-response');
        return;
      }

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
          captcha_id: captcha.id,
          captcha: captcha.respuesta,

        });
        

        setSuccessMsg('¡Registro exitoso! Bienvenido a SKYED.');

        setTimeout(() => {
          // El registro ya deja la sesión iniciada (AuthContext guarda el
          // token), así que no tiene sentido mandarlo a /login.
          navigate('/', { replace: true });
        }, 2500);

      } catch (err) {
        const mensaje = err instanceof Error ? err.message : 'No se pudo crear la cuenta.';
        const mensajeNormalizado = mensaje.toLocaleLowerCase();
        const campo = mensajeNormalizado.includes('captcha') || mensajeNormalizado.includes('verificación')
          ? 'captcha-response'
          : mensajeNormalizado.includes('correo') || mensajeNormalizado.includes('email')
            ? 'email'
            : mensajeNormalizado.includes('documento') || mensajeNormalizado.includes('pasaporte')
              ? 'documento'
              : mensajeNormalizado.includes('teléfono') || mensajeNormalizado.includes('telefono')
                ? 'telefono'
                : mensajeNormalizado.includes('nacimiento') || mensajeNormalizado.includes('fecha')
                  ? 'fechaNac'
                  : mensajeNormalizado.includes('contraseña') || mensajeNormalizado.includes('password')
                    ? 'password'
                      : mensajeNormalizado.includes('apellido')
                        ? 'apellido'
                        : mensajeNormalizado.includes('nombre')
                          ? 'nombre'
                          : mensajeNormalizado.includes('términos') || mensajeNormalizado.includes('terminos')
                            ? 'terms'
                    : '';
        if (campo) focusInvalidField(campo);
        setError(mensaje);
        setTimeout(() => setError(''), 4000);
        setIntentoCaptcha((n) => n + 1);
      }

      setLoading(false);
    }

  return (
    <PrincipalWrapper>
      <AuthTopbar />

      <div className="auth-grid" id="main">
        <aside className="auth-aside">
          <div className="aside-blob aside-blob--purple" />
          <div className="aside-blob aside-blob--blue" />
          <div className="aside-blob aside-blob--gold" />

          <div className="aside-content">
            <span className="aside-eyebrow">
              <i className="ti ti-sparkles" />
              &nbsp; Únete gratis
            </span>

            <h1 className="aside-title">
              Únete a la{' '}
              <span className="hl">
                comunidad SKYED
              </span>
            </h1>

            <p className="aside-subtitle">
              Crea tu cuenta gratis y obtén acceso a todos
              los beneficios de la plataforma de eventos
              de ciclismo.
            </p>

            <ul className="aside-features">
              <li>
                <span className="feat-ico">
                  <i className="ti ti-bolt" />
                </span>
                Inscripción rápida en eventos
              </li>
              <li>
                <span className="feat-ico">
                  <i className="ti ti-discount-2" />
                </span>
                Descuentos exclusivos para miembros
              </li>
              <li>
                <span className="feat-ico">
                  <i className="ti ti-bell" />
                </span>
                Notificaciones de nuevos eventos
              </li>
            </ul>
          </div>
        </aside>

        <main className="auth-main">
          <div className="auth-card">
            <Link title="Volver a iniciar sesión"
              to="/login"
              className="auth-back"
            >
              <i className="ti ti-arrow-left" />
              Volver
            </Link>

            <h2 className="auth-heading">
              Crear cuenta
            </h2>

            <p className="auth-subheading">
              Solo te tomará un minuto.
            </p>

            <form onSubmit={submit} noValidate>
              {/* DOCUMENTO */}
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label" htmlFor="tipoDocumento">
                    Tipo de documento <span className="req">*</span>
                  </label>
                  <select
                    id="tipoDocumento"
                    className="form-select"
                    data-state={invalidField === 'tipoDocumento' ? 'invalid' : undefined}
                    aria-invalid={invalidField === 'tipoDocumento' || undefined}
                    required
                    value={tipoDocumento}
                    onChange={(e) => {
                      const tipo = e.target.value;
                      setTipoDocumento(tipo);
                      setDocumento((actual) => limpiarDocumento(actual, tipo));
                      clearInvalidField('tipoDocumento');
                      clearInvalidField('documento');
                    }}
                  >
                    <option value="">Selecciona</option>
                    <option value="cedula_ciudadania">Cédula de ciudadanía</option>
                    <option value="tarjeta_identidad">Tarjeta de identidad</option>
                    <option value="cedula_extranjeria">Cédula de extranjería</option>
                    <option value="pasaporte">Pasaporte</option>
                  </select>
                </div>

                <div className="form-group">
                  <label className="form-label" htmlFor="documento">
                    Número de documento <span className="req">*</span>
                  </label>
                  <input
                    type="text"
                    id="documento"
                    className="form-input"
                    data-state={invalidField === 'documento' ? 'invalid' : undefined}
                    aria-invalid={invalidField === 'documento' || undefined}
                    placeholder={tipoDocumento === 'pasaporte' ? 'Ej. AB123456' : tipoDocumento ? 'Escribe tu número' : 'Selecciona primero el tipo'}
                    inputMode={tipoDocumento === 'pasaporte' ? 'text' : 'numeric'}
                    autoCapitalize="characters"
                    maxLength={tipoDocumento === 'pasaporte' ? 9 : 12}
                    disabled={!tipoDocumento}
                    required
                    value={documento}
                    onChange={(e) => {
                      setDocumento(limpiarDocumento(e.target.value, tipoDocumento));
                      clearInvalidField('documento');
                    }}
                  />
                  {tipoDocumento === 'pasaporte' && (
                    <div className="form-hint">2 letras seguidas de 6 o 7 números (8 o 9 caracteres).</div>
                  )}
                </div>
              </div>

              {/* NOMBRE */}
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label" htmlFor="nombre">
                    Nombre <span className="req">*</span>
                  </label>
                  <input
                    type="text"
                    id="nombre"
                    className="form-input"
                    data-state={invalidField === 'nombre' ? 'invalid' : undefined}
                    aria-invalid={invalidField === 'nombre' || undefined}
                    placeholder="Juan"
                    maxLength={50}
                    autoComplete="given-name"
                    required
                    value={nombre}
                    onChange={(e) => {
                      handleNameChange(e.target.value, setNombre);
                      clearInvalidField('nombre');
                    }}
                  />
                </div>

                <div className="form-group">
                  <label className="form-label" htmlFor="apellido">
                    Apellido <span className="req">*</span>
                  </label>
                  <input
                    type="text"
                    id="apellido"
                    className="form-input"
                    data-state={invalidField === 'apellido' ? 'invalid' : undefined}
                    aria-invalid={invalidField === 'apellido' || undefined}
                    placeholder="Pérez"
                    maxLength={50}
                    autoComplete="family-name"
                    required
                    value={apellido}
                    onChange={(e) => {
                      handleNameChange(e.target.value, setApellido);
                      clearInvalidField('apellido');
                    }}
                  />
                </div>
              </div>

              <p className="form-hint" style={{ margin: '-0.75rem 0 1.25rem' }}>
                Solo letras y espacios.
              </p>

              {/* EMAIL */}
              <div className="form-group">
                <label className="form-label" htmlFor="email">
                  Correo electrónico <span className="req">*</span>
                </label>
                <input
                  type="email"
                  id="email"
                  className="form-input"
                  data-state={invalidField === 'email' ? 'invalid' : undefined}
                  aria-invalid={invalidField === 'email' || undefined}
                  placeholder="nombre@correo.com"
                  autoComplete="email"
                  maxLength={80}
                  required
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    clearInvalidField('email');
                  }}
                />
              </div>

              {/* TELÉFONO Y FECHA */}
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label" htmlFor="telefono">
                    Teléfono <span className="req">*</span>
                  </label>
                  <input
                    type="text"
                    id="telefono"
                    className="form-input"
                    data-state={invalidField === 'telefono' ? 'invalid' : undefined}
                    aria-invalid={invalidField === 'telefono' || undefined}
                    placeholder="3001234567"
                    inputMode="numeric"
                    maxLength={15}
                    required
                    value={telefono}
                    onChange={(e) => {
                      handleNumberChange(e.target.value, setTelefono);
                      clearInvalidField('telefono');
                    }}
                  />
                  <div className="form-hint">Solo números (7-15)</div>
                </div>

                <div className="form-group">
                  <label className="form-label" htmlFor="fechaNac">
                    Fecha de nacimiento <span className="req">*</span>
                  </label>
                  <input
                    type="date"
                    id="fechaNac"
                    className="form-input"
                    data-state={invalidField === 'fechaNac' ? 'invalid' : undefined}
                    aria-invalid={invalidField === 'fechaNac' || undefined}
                    required
                    max={maxDateString} // Añade esta línea
                    value={fechaNac}
                    onChange={(e) => {
                      setFechaNac(e.target.value);
                      clearInvalidField('fechaNac');
                    }}
                  />
                  <div className="form-hint">Debes tener al menos 10 años para registrarte.</div>
                </div>
              </div>

              {/* CONTRASEÑA */}
              <div className="form-group">
                <label className="form-label" htmlFor="password">
                  Contraseña <span className="req">*</span>
                </label>
                <div className="input-wrap">
                  <input
                    type={showPass ? 'text' : 'password'}
                    id="password"
                    className="form-input"
                    data-state={invalidField === 'password' ? 'invalid' : undefined}
                    aria-invalid={invalidField === 'password' || undefined}
                    placeholder="••••••••"
                    autoComplete="new-password"
                    maxLength={50}
                    required
                    value={password}
                    onChange={(e) => {
                      setPassword(e.target.value);
                      clearInvalidField('password');
                    }}
                    style={{
                      borderColor: hasPasswordError ? '#fca5a5' : undefined,
                      outline: 'none'
                    }}
                  />
                  <button title={showPass ? 'Ocultar contraseña' : 'Mostrar contraseña'}
                    type="button"
                    className="toggle-pass"
                    aria-label="Mostrar contraseña"
                    onClick={() => setShowPass((s) => !s)}
                  >
                    👁
                  </button>
                </div>

                {/* Barra de seguridad */}
                <div 
                  className="password-strength" 
                  style={{ 
                    height: '4px', 
                    backgroundColor: '#e2e8f0', 
                    marginTop: '8px', 
                    borderRadius: '2px', 
                    overflow: 'hidden' 
                  }}
                >
                  <div
                    className="bar"
                    style={{
                      width: `${pwdStrength}%`,
                      backgroundColor: getBarColor(pwdStrength),
                      height: '100%',
                      transition: 'width 0.3s ease, background-color 0.3s ease'
                    }}
                  />
                </div>

                <div className="form-hint" style={{ marginTop: '8px', color: '#64748b' }}>
                  Mínimo 8 caracteres, una mayúscula, una minúscula y un número.
                </div>
              </div>

              {/* CONFIRMAR CONTRASEÑA */}
              <div className="form-group">
                <label className="form-label" htmlFor="password-confirm">
                  Confirmar contraseña <span className="req">*</span>
                </label>
                <div className="input-wrap">
                  <input
                    type={showConfirm ? 'text' : 'password'}
                    id="password-confirm"
                    className="form-input"
                    data-state={invalidField === 'password-confirm' ? 'invalid' : undefined}
                    aria-invalid={invalidField === 'password-confirm' || undefined}
                    placeholder="••••••••"
                    autoComplete="new-password"
                    maxLength={50}
                    required
                    value={confirm}
                    onChange={(e) => {
                      setConfirm(e.target.value);
                      clearInvalidField('password-confirm');
                    }}
                    style={{
                      borderColor: isMismatch ? '#fca5a5' : undefined,
                      outline: 'none'
                    }}
                  />
                  <button title={showConfirm ? 'Ocultar contraseña' : 'Mostrar contraseña'}
                    type="button"
                    className="toggle-pass"
                    aria-label="Mostrar contraseña"
                    onClick={() => setShowConfirm((s) => !s)}
                  >
                    👁
                  </button>
                </div>

                {/* Alerta de no coincidencia estructurada en dos columnas */}
                {isMismatch && (
                  <div style={{ 
                    display: 'flex', 
                    justifyContent: 'space-between', 
                    gap: '1rem',
                    marginTop: '8px', 
                    fontSize: '0.85rem' 
                  }}>
                    <span style={{ color: '#ef4444', fontWeight: '500', flex: 1 }}>
                      ⚠ Las contraseñas no coinciden.
                    </span>
                    <span style={{ color: '#ef4444', opacity: 0.8, flex: 1, textAlign: 'left' }}>
                      Debe coincidir exactamente con la contraseña anterior.
                    </span>
                  </div>
                )}
              </div>

              {/* TÉRMINOS */}
              <div className="checkbox-row">
                <input
                  type="checkbox"
                  id="terms"
                  className={invalidField === 'terms' ? 'invalid' : undefined}
                  aria-invalid={invalidField === 'terms' || undefined}
                  checked={terms}
                  onChange={(e) => {
                    setTerms(e.target.checked);
                    clearInvalidField('terms');
                  }}
                />
                <label htmlFor="terms">
                  Acepto los{' '}
                  <button title="Leer los términos y condiciones"
                    type="button"
                    className="link-terminos"
                    onClick={() => setTermsOpen(true)}
                  >
                    términos y condiciones
                  </button>
                  {' '}y la{' '}
                  <button title="Leer la política de privacidad"
                    type="button"
                    className="link-terminos"
                    onClick={() => setTermsOpen(true)}
                  >
                    política de privacidad
                  </button>
                  <span className="req">*</span>
                </label>
              </div>

              {/* NO SOY UN ROBOT */}
              <Captcha
                key={intentoCaptcha}
                onCambio={setCaptcha}
                onEntrada={() => clearInvalidField('captcha-response')}
                invalido={invalidField === 'captcha-response'}
              />

              {/* BOTÓN REGISTRO */}
            <button title={loading ? 'Creando cuenta…' : 'Crear tu cuenta en SKYED'} type="submit" className="form-submit" disabled={loading}>
                {loading ? 'Creando cuenta...' : 'Crear cuenta'}
                {!loading && <i className="ti ti-arrow-right" />}
            </button>

              <p className="form-footer" style={{ marginTop: '1.5rem' }}>
                ¿Ya tienes cuenta?{' '}
                <Link title="Ir a iniciar sesión" to="/login" className="link-accent">
                  Inicia sesión
                </Link>
              </p>
            </form>
          </div>
        </main>
      </div>

      <TermsModal
        isOpen={termsOpen}
        onClose={() => setTermsOpen(false)}
        onAccept={() => {
          setTerms(true);
          setTermsOpen(false);
        }}
        variant="principal"
      />

      <footer className="footer">
        <span>© 2026 SKYED · Sogamoso, Boyacá, Colombia</span>
        <div className="footer-links">
          <button title="Leer los términos y condiciones" type="button" onClick={() => setTermsOpen(true)}>Términos</button>
          <button title="Leer la política de privacidad" type="button" onClick={() => setTermsOpen(true)}>Privacidad</button>
          <a title="Contactar con soporte" href="#">Soporte</a>
        </div>
      </footer>

      {/* TOAST DE ÉXITO */}
      {successMsg && (
        <>
          <style>
            {`
              @keyframes shrinkBarSuccess { from { width: 100%; } to { width: 0%; } }
              @keyframes slideIn { from { transform: translateX(100%); opacity: 0; } to { transform: translateX(0); opacity: 1; } }
            `}
          </style>
          <div style={{
            position: 'fixed',
            top: '24px',
            right: '24px',
            backgroundColor: '#ffffff',
            borderRadius: '8px',
            boxShadow: '0 10px 25px rgba(0,0,0,0.1)',
            zIndex: 9999,
            overflow: 'hidden',
            minWidth: '300px',
            animation: 'slideIn 0.3s ease-out forwards'
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px', padding: '16px 24px', borderLeft: '4px solid #22c55e' }}>
              <span style={{ fontSize: '1.2rem' }}>✅</span>
              <span style={{ color: '#1e293b', fontSize: '0.95rem', fontWeight: '500' }}>{successMsg}</span>
            </div>
            <div style={{ height: '4px', backgroundColor: '#22c55e', animation: 'shrinkBarSuccess 2.5s linear forwards' }} />
          </div>
        </>
      )}

      {/* TOAST DE ERROR */}
      {error && (
        <>
          <style>
            {`
              @keyframes shrinkBarError { from { width: 100%; } to { width: 0%; } }
              @keyframes slideIn { from { transform: translateX(100%); opacity: 0; } to { transform: translateX(0); opacity: 1; } }
            `}
          </style>
          <div style={{
            position: 'fixed',
            top: successMsg ? '100px' : '24px', // Se desplaza hacia abajo si ambas alertas aparecen juntas
            right: '24px',
            backgroundColor: '#ffffff',
            borderRadius: '8px',
            boxShadow: '0 10px 25px rgba(0,0,0,0.1)',
            zIndex: 9999,
            overflow: 'hidden',
            minWidth: '300px',
            animation: 'slideIn 0.3s ease-out forwards'
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px', padding: '16px 24px', borderLeft: '4px solid #ef4444' }}>
              <span style={{ fontSize: '1.2rem' }}>⚠️</span>
              <span style={{ color: '#1e293b', fontSize: '0.95rem', fontWeight: '500' }}>{error}</span>
            </div>
            <div style={{ height: '4px', backgroundColor: '#ef4444', animation: 'shrinkBarError 4s linear forwards' }} />
          </div>
        </>
      )}
    </PrincipalWrapper>
  );
}