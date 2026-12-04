import { useEffect, useMemo, useRef, useState } from "react";
import {
  Bike,
  Check,
  Copy,
  Eye,
  EyeOff,
  KeyRound,
  Loader2,
  Lock,
  Pencil,
  Save,
  Search,
  Shield,
  ShieldCheck,
  Sparkles,
  User,
  UserPlus,
  Users,
  X,
} from "lucide-react";
import { userService } from "../../services/userRoleService";
import {
  errorContrasena,
  errorCorreo,
  errorFechaNacimiento,
  errorNombrePersona,
  normalizarCorreo,
  soloDigitos,
  soloLetras,
} from "../../utils/validaciones";
import { capitalizar } from "../../utils/texto";
import { DRAFT_PREFIX, clearDraft, clearDrafts, usePersistentState } from "../../utils/borradorFormulario";
import type { useConfirmacion } from "../shared/ConfirmDialog";
import "../../styles/deportivo/AdminUsuarios.css";
import { createPortal } from "react-dom";
import TermsModal from "../shared/TermsModal";
import type { Avisar } from "../shared/Avisos";

type Confirmar = ReturnType<typeof useConfirmacion>["confirmar"];

/* ================================================================
   TIPOS Y DATOS BASE
================================================================ */

export type UsuarioFila = {
  id_u: number;
  nombre_u: string;
  apellido_u?: string;
  correo_u: string;
  estado_u?: string;
  /** Foto de perfil (la API la manda en la lista de usuarios). */
  foto_url?: string | null;
  roles?: Array<{
    id_rol?: number;
    nombre_rol: string;
    pivot?: { contexto: string };
  }>;
};

type Contexto = "deportivo" | "social" | "general";

const CONTEXTOS: Array<{ value: Contexto; label: string }> = [
  { value: "deportivo", label: "Deportivo" },
  { value: "social", label: "Social" },
  { value: "general", label: "General" },
];

/** Roles que maneja la API, con su texto y color para mostrarlos. */
const ROLES: Array<{
  nombre: string;
  etiqueta: string;
  descripcion: string;
  tono: "teal" | "blue" | "violet" | "amber";
  icono: typeof Bike;
  /** Contexto en el que normalmente vive el rol (así se crean las cuentas base). */
  contextoBase: Contexto;
}> = [
  { nombre: "participante", etiqueta: "Participante", descripcion: "Se inscribe y compite en los eventos deportivos.", tono: "teal", icono: Bike, contextoBase: "deportivo" },
  { nombre: "cliente", etiqueta: "Cliente", descripcion: "Reserva y gestiona eventos sociales.", tono: "blue", icono: User, contextoBase: "social" },
  { nombre: "adminDeportivo", etiqueta: "Admin deportivo", descripcion: "Administra eventos, pagos, kits y usuarios deportivos.", tono: "violet", icono: ShieldCheck, contextoBase: "deportivo" },
  { nombre: "adminSocial", etiqueta: "Admin social", descripcion: "Administra el módulo de eventos sociales.", tono: "amber", icono: Shield, contextoBase: "social" },
];

const rolInfo = (nombre: string) =>
  ROLES.find((r) => r.nombre === nombre) ?? {
    nombre,
    etiqueta: nombre,
    descripcion: "",
    tono: "blue" as const,
    icono: User,
    contextoBase: "general" as Contexto,
  };

/**
 * Jerarquía del panel deportivo:
 *  - El admin deportivo no ve a los admin sociales ni puede asignar ese rol.
 *  - Un admin no puede cambiarle los roles a otro admin (solo verlos).
 */
export const ROLES_ASIGNABLES = ROLES.filter((r) => r.nombre !== "adminSocial");
export const esAdminSocial = (u: UsuarioFila) => !!u.roles?.some((r) => r.nombre_rol === "adminSocial");
export const esAdmin = (u: UsuarioFila) => !!u.roles?.some((r) => r.nombre_rol.startsWith("admin"));

/** Roles de usuario normal: el registro es uno solo para toda la plataforma. */
const ROLES_BASE = ["participante", "cliente"];

/**
 * ¿Este usuario se muestra en el panel de este módulo?
 *  - Nunca aparece el administrador del otro módulo (ni quien administra los dos).
 *  - Los usuarios normales (participante o cliente, o sin rol) aparecen en los
 *    dos paneles: se registran una sola vez y pueden inscribirse y reservar.
 *  - El personal (admin o asistente) solo aparece en el panel de su módulo.
 */
export function perteneceAlModulo(u: UsuarioFila, modulo: "deportivo" | "social"): boolean {
  const roles = u.roles ?? [];
  const adminDelOtro = modulo === "social" ? "adminDeportivo" : "adminSocial";
  if (roles.some((r) => r.nombre_rol === adminDelOtro)) return false;
  if (!roles.length) return true;
  return roles.some((r) => {
    if (ROLES_BASE.includes(r.nombre_rol)) return true;
    const ctx = (r.pivot?.contexto ?? rolInfo(r.nombre_rol).contextoBase).toLowerCase();
    return ctx === modulo || ctx === "general";
  });
}

const TIPOS_DOCUMENTO = [
  { value: "cedula_ciudadania", label: "Cédula de ciudadanía" },
  { value: "tarjeta_identidad", label: "Tarjeta de identidad" },
  { value: "cedula_extranjeria", label: "Cédula de extranjería" },
  { value: "pasaporte", label: "Pasaporte" },
];

/** El número cambia de nombre, ejemplo y formato según el tipo: el pasaporte lleva letras y números. */
type ReglaDocumento = { etiqueta: string; placeholder: string; alfanumerico: boolean };
const REGLA_DOCUMENTO_GENERICA: ReglaDocumento = { etiqueta: "Número de documento", placeholder: "Ej. 1052345678", alfanumerico: false };
const REGLAS_DOCUMENTO: Record<string, ReglaDocumento> = {
  cedula_ciudadania: { etiqueta: "Número de cédula de ciudadanía", placeholder: "Ej. 1052345678", alfanumerico: false },
  tarjeta_identidad: { etiqueta: "Número de tarjeta de identidad", placeholder: "Ej. 1052345678", alfanumerico: false },
  cedula_extranjeria: { etiqueta: "Número de cédula de extranjería", placeholder: "Ej. 1234567", alfanumerico: false },
  // El documento se guarda como número (bigint) y el backend solo acepta dígitos:
  // con letras la creación fallaba. Se escriben solo los números del pasaporte.
  pasaporte: { etiqueta: "Número de pasaporte (solo números)", placeholder: "Ej. 12345678", alfanumerico: false },
};
const reglaDocumento = (tipo: string): ReglaDocumento => REGLAS_DOCUMENTO[tipo] ?? REGLA_DOCUMENTO_GENERICA;
/** Deja solo lo que admite el tipo: dígitos, o letras y números (en mayúscula) para el pasaporte. */
const limpiarDocumento = (tipo: string, valor: string) =>
  reglaDocumento(tipo).alfanumerico ? valor.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 12) : soloDigitos(valor, 12);
/** Mensaje de error del número de documento según el tipo. */
function errorDocumento(tipo: string, doc: string): string | null {
  const regla = reglaDocumento(tipo);
  const nombre = regla.etiqueta.toLowerCase();
  if (!doc) return `Escribe el ${nombre}.`;
  if (doc.length < 5 || doc.length > 12) {
    return `El ${nombre} debe tener entre 5 y 12 ${regla.alfanumerico ? "caracteres (letras y números)" : "dígitos"}.`;
  }
  if (!regla.alfanumerico && /^0+$/.test(doc)) return `El ${nombre} no es válido.`;
  return null;
}

const quitarTildes = (v: string) => v.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

const nombreCompleto = (u: UsuarioFila) => `${u.nombre_u} ${u.apellido_u ?? ""}`.trim();

const iniciales = (u: UsuarioFila) =>
  `${u.nombre_u?.[0] ?? ""}${u.apellido_u?.[0] ?? ""}`.toUpperCase() || "?";

/* ================================================================
   PIEZAS COMPARTIDAS
================================================================ */

export function Avatar({ usuario, grande }: { usuario: UsuarioFila; grande?: boolean }) {
  // Si la foto no carga (borrada o sin conexión), se vuelve a las iniciales.
  const [fallo, setFallo] = useState<string | null>(null);
  const foto = usuario.foto_url && usuario.foto_url !== fallo ? usuario.foto_url : null;
  return (
    <span className={`usr-avatar usr-av-${usuario.id_u % 5} ${grande ? "grande" : ""} ${foto ? "con-foto" : ""}`} aria-hidden="true">
      {foto
        ? <img src={foto} alt="" draggable={false} onError={() => setFallo(foto)} />
        : iniciales(usuario)}
    </span>
  );
}

/** Etiqueta de color con el nombre del rol (y su contexto, si se indica). */
export function RolChip({ nombre, contexto, onQuitar, bloqueado, motivoBloqueo, ocupado }: {
  nombre: string;
  contexto?: string;
  onQuitar?: () => void;
  bloqueado?: boolean;
  motivoBloqueo?: string;
  ocupado?: boolean;
}) {
  const info = rolInfo(nombre);
  const Icono = info.icono;
  return (
    <span className={`usr-chip tono-${info.tono}`} title={contexto ? `${info.etiqueta} · ${contexto}` : info.etiqueta}>
      <Icono size={13} />
      <b>{info.etiqueta}</b>
      {contexto && <em>{contexto}</em>}
      {onQuitar && (
        bloqueado ? (
          <span className="usr-chip-lock" title={motivoBloqueo}><Lock size={12} /></span>
        ) : (
          <button
            type="button"
            className="usr-chip-x"
            title={`Quitar el rol ${info.etiqueta}`}
            aria-label={`Quitar el rol ${info.etiqueta}`}
            disabled={ocupado}
            onClick={onQuitar}
          >
            <X size={12} />
          </button>
        )
      )}
    </span>
  );
}

/**
 * Roles de un usuario en la tabla: hasta 3 etiquetas y un "+N".
 * Con `modulo`, solo muestra los roles de ese módulo (y los generales): en el
 * panel Social sale "Cliente · Social" y no "Participante · Deportivo".
 */
export function RolesDeUsuario({ usuario, modulo }: { usuario: UsuarioFila; modulo?: "deportivo" | "social" }) {
  const todos = usuario.roles ?? [];
  const roles = modulo
    ? todos.filter((r) => {
        const ctx = (r.pivot?.contexto ?? rolInfo(r.nombre_rol).contextoBase).toLowerCase();
        return ctx === modulo || ctx === "general";
      })
    : todos;
  // Un usuario normal tiene acceso a las dos páginas y su rol cambia según
  // dónde esté: en Social es cliente y en Deportivo participante. Si en la base
  // solo tiene el rol del otro módulo, aquí se muestra el que le corresponde.
  if (modulo && todos.some((r) => ROLES_BASE.includes(r.nombre_rol))
      && !roles.some((r) => ROLES_BASE.includes(r.nombre_rol))) {
    roles.unshift({ nombre_rol: modulo === "social" ? "cliente" : "participante", pivot: { contexto: modulo } } as (typeof todos)[number]);
  }
  if (!roles.length) return <span className="usr-sin-roles">{todos.length ? "Sin rol en este módulo" : "Sin roles"}</span>;
  const vistos = roles.slice(0, 3);
  return (
    <div className="usr-chips">
      {vistos.map((r, i) => (
        <RolChip key={`${r.nombre_rol}-${r.pivot?.contexto ?? i}`} nombre={r.nombre_rol} contexto={r.pivot?.contexto} />
      ))}
      {roles.length > vistos.length && <span className="usr-mas">+{roles.length - vistos.length}</span>}
    </div>
  );
}

function ModalBase({ titulo, subtitulo, ancho, onClose, cerrarFuera = true, children }: {
  titulo: string;
  subtitulo?: string;
  ancho?: boolean;
  onClose: () => void;
  cerrarFuera?: boolean;
  children: React.ReactNode;
}) {
  return (
    <div
      className="admin-modal-backdrop"
      onMouseDown={(e) => {
        if (cerrarFuera && e.target === e.currentTarget) onClose();
      }}
    >
      <div className={`admin-modal ${ancho ? "usr-modal-ancho" : ""}`} role="dialog" aria-modal="true" aria-label={titulo}>
        <div className="admin-modal-head">
          <div>
            <h2>{titulo}</h2>
            {subtitulo && <p>{subtitulo}</p>}
          </div>
          <button title="Cerrar" className="icon-btn" onClick={onClose} aria-label="Cerrar" type="button">
            <X size={19} />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

/* ================================================================
   GESTIONAR ROLES
================================================================ */

export function RolesModal({ users, inicialId, yoId, modulo = "deportivo", esSuperAdmin = false, onClose, onCambio, notify, confirmar }: {
  users: UsuarioFila[];
  /** Usuario que se abre ya seleccionado (desde el botón de su fila). */
  inicialId: number | null;
  /** Id del administrador que está usando el panel (no puede quitarse su propio rol). */
  yoId?: number;
  modulo?: "deportivo" | "social";
  esSuperAdmin?: boolean;
  onClose: () => void;
  /** Se llama tras asignar o quitar un rol para que el panel recargue la lista. */
  onCambio: () => Promise<void>;
  notify: Avisar;
  confirmar: Confirmar;
}) {
  const prefijoBorrador = `${DRAFT_PREFIX}roles:${modulo}:`;
  const [selId, setSelId] = usePersistentState<number | null>(`${prefijoBorrador}usuario`, inicialId);
  const [busqueda, setBusqueda] = usePersistentState(`${prefijoBorrador}busqueda`, "");
  const [rol, setRol] = usePersistentState(`${prefijoBorrador}rol`, modulo === "social" ? "cliente" : "participante");
  const [contexto, setContexto] = usePersistentState<Contexto>(`${prefijoBorrador}contexto`, modulo);
  const cerrar = () => { clearDrafts(prefijoBorrador); onClose(); };
  const [ocupado, setOcupado] = useState(false);

  const visibles = useMemo(
    () => esSuperAdmin ? users : users.filter((u) => perteneceAlModulo(u, modulo)),
    [users, modulo, esSuperAdmin],
  );
  const sel = visibles.find((u) => u.id_u === selId) ?? null;
  const soloLectura = !!sel && !esSuperAdmin && esAdmin(sel) && sel.id_u !== yoId;
  const rolesAsignables = modulo === "social"
    ? ROLES.filter((r) => r.nombre === "cliente" || r.nombre === "adminSocial")
    : ROLES_ASIGNABLES;
  const rolesDelModulo = sel?.roles?.filter((r) => {
    const ctx = (r.pivot?.contexto ?? "general").toLowerCase();
    return ctx === modulo || ctx === "general";
  }) ?? [];

  const lista = useMemo(() => {
    const q = quitarTildes(busqueda.trim());
    return visibles.filter((u) => !q || quitarTildes(`${nombreCompleto(u)} ${u.correo_u}`).includes(q));
  }, [visibles, busqueda]);

  const yaLoTiene = !!sel?.roles?.some(
    (r) => r.nombre_rol === rol && (r.pivot?.contexto ?? "general") === contexto,
  );

  const asignar = async () => {
    if (!sel || soloLectura || yaLoTiene || ocupado) return;
    setOcupado(true);
    try {
      await userService.asignarRol(sel.id_u, rol, contexto);
      notify(`Rol ${rolInfo(rol).etiqueta} asignado a ${nombreCompleto(sel)}`);
      await onCambio();
    } catch (err) {
      notify(err instanceof Error ? err.message : "No se pudo asignar el rol.", "error");
    } finally {
      setOcupado(false);
    }
  };

  const quitar = async (idRol: number | undefined, nombreRol: string, ctx: string) => {
    if (!sel || soloLectura || idRol == null || ocupado) return;
    const ok = await confirmar({
      titulo: "Quitar rol",
      mensaje: `¿Quitar el rol ${rolInfo(nombreRol).etiqueta} (${ctx}) a ${nombreCompleto(sel)}?`,
      confirmar: "Quitar rol",
      tipo: "peligro",
    });
    if (!ok) return;
    setOcupado(true);
    try {
      await userService.quitarRol(sel.id_u, idRol, ctx);
      notify(`Rol ${rolInfo(nombreRol).etiqueta} quitado`);
      await onCambio();
    } catch (err) {
      notify(err instanceof Error ? err.message : "No se pudo quitar el rol.", "error");
    } finally {
      setOcupado(false);
    }
  };

  return (
    <ModalBase
      titulo="Gestionar roles"
      subtitulo="Elige un usuario para ver sus roles, asignarle uno nuevo o quitarle uno."
      ancho
      onClose={cerrar}
    >
      <div className="usr-roles">
        {/* ---------- Lista de usuarios ---------- */}
        <aside className="usr-lista">
          <label className="usr-buscar">
            <Search size={15} />
            <input
              type="search"
              value={busqueda}
              onChange={(e) => setBusqueda(e.target.value)}
              placeholder="Buscar por nombre o correo"
              aria-label="Buscar usuario"
            />
          </label>
          <ul>
            {lista.map((u) => (
              <li key={u.id_u}>
                <button
                  type="button"
                  className={`usr-item ${u.id_u === selId ? "activo" : ""}`}
                  title={`Gestionar los roles de ${nombreCompleto(u)}`}
                  onClick={() => setSelId(u.id_u)}
                >
                  <Avatar usuario={u} />
                  <span className="usr-item-texto">
                    <strong>{nombreCompleto(u)}</strong>
                    <small>{u.correo_u}</small>
                  </span>
                  <span className="usr-item-n" title="Cantidad de roles">{u.roles?.length ?? 0}</span>
                </button>
              </li>
            ))}
            {!lista.length && (
              <li className="usr-vacio-lista">
                {visibles.length ? "Ningún usuario coincide con la búsqueda." : "No hay usuarios cargados."}
              </li>
            )}
          </ul>
        </aside>

        {/* ---------- Detalle del usuario ---------- */}
        <section className="usr-detalle">
          {!sel ? (
            <div className="usr-vacio">
              <Users size={34} />
              <strong>Selecciona un usuario</strong>
              <span>Verás aquí sus roles actuales y podrás cambiarlos.</span>
            </div>
          ) : (
            <>
              <div className="usr-perfil">
                <Avatar usuario={sel} grande />
                <div>
                  <h3>{nombreCompleto(sel)}</h3>
                  <p>{sel.correo_u}</p>
                </div>
                <span className={`admin-badge ${sel.estado_u ?? "activo"}`}>{sel.estado_u ?? "activo"}</span>
              </div>

              <h4 className="usr-subtitulo">Roles actuales</h4>
              {rolesDelModulo.length ? (
                <div className="usr-chips grandes">
                  {rolesDelModulo.map((r, i) => {
                    const ctx = r.pivot?.contexto ?? "general";
                    const propio = sel.id_u === yoId && r.nombre_rol.toLowerCase().startsWith("admin");
                    return (
                      <RolChip
                        key={`${r.nombre_rol}-${ctx}-${i}`}
                        nombre={r.nombre_rol}
                        contexto={ctx}
                        ocupado={ocupado}
                        bloqueado={propio || r.id_rol == null}
                        motivoBloqueo={propio ? "No puedes quitarte tu propio rol de administrador." : "Este rol no se puede quitar desde aquí."}
                        onQuitar={soloLectura ? undefined : () => quitar(r.id_rol, r.nombre_rol, ctx)}
                      />
                    );
                  })}
                </div>
              ) : (
                <p className="usr-aviso">Este usuario aún no tiene roles asignados en este módulo.</p>
              )}

              {soloLectura ? (
                <p className="usr-aviso bloqueado">
                  <Lock size={14} /> Esta persona es administradora: puedes ver sus roles, pero solo ella misma o el sistema pueden cambiarlos.
                </p>
              ) : (
                <>
                <h4 className="usr-subtitulo">Asignar un rol</h4>
                <div className="usr-roles-grid" role="radiogroup" aria-label="Rol a asignar">
                  {rolesAsignables.map((r) => {
                    const Icono = r.icono;
                    const activo = rol === r.nombre;
                    return (
                      <button
                        key={r.nombre}
                        type="button"
                        role="radio"
                        aria-checked={activo}
                        title={`Elegir el rol ${r.etiqueta}`}
                        className={`usr-rol-card tono-${r.tono} ${activo ? "activo" : ""}`}
                        onClick={() => { setRol(r.nombre); setContexto(r.contextoBase); }}
                      >
                        <span className="usr-rol-icono"><Icono size={18} /></span>
                        <span className="usr-rol-texto">
                          <strong>{r.etiqueta}</strong>
                          <small>{r.descripcion}</small>
                        </span>
                        {activo && <Check size={16} className="usr-rol-check" />}
                      </button>
                    );
                  })}
                </div>

                <div className="usr-asignar-fila">
                  <div className="usr-contexto" role="radiogroup" aria-label="Contexto del rol">
                    <span>Contexto</span>
                    <div className="usr-segmentos">
                      {CONTEXTOS.map((c) => (
                        <button
                          key={c.value}
                          type="button"
                          role="radio"
                          aria-checked={contexto === c.value}
                          title={`Aplicar el rol en el contexto ${c.label.toLowerCase()}`}
                          className={contexto === c.value ? "activo" : ""}
                          onClick={() => setContexto(c.value)}
                        >
                          {c.label}
                        </button>
                      ))}
                    </div>
                  </div>
                  <button
                    type="button"
                    className="primary-btn"
                    title={yaLoTiene ? "El usuario ya tiene este rol en este contexto" : "Asignar el rol seleccionado al usuario"}
                    disabled={ocupado || yaLoTiene}
                    onClick={asignar}
                  >
                    {ocupado ? <Loader2 size={16} className="usr-girar" /> : <ShieldCheck size={16} />}
                    {yaLoTiene ? "Ya lo tiene" : "Asignar rol"}
                  </button>
                </div>
                </>
              )}
            </>
          )}
        </section>
      </div>
    </ModalBase>
  );
}


/* ================================================================
   NUEVO USUARIO
   Lo usan el panel deportivo y el panel social. Mismas reglas que el
   registro público (y que el backend), con el error bajo cada campo.
================================================================ */

const MAYUS = "ABCDEFGHJKLMNPQRSTUVWXYZ";
const MINUS = "abcdefghijkmnopqrstuvwxyz";
const NUMS = "23456789";

/** Contraseña aleatoria de 12 caracteres que cumple las reglas (mayúscula, minúscula y número). */
function generarClave(): string {
  const azar = (n: number) => {
    const a = new Uint32Array(1);
    crypto.getRandomValues(a);
    return a[0] % n;
  };
  const tomar = (s: string) => s[azar(s.length)];
  const todo = MAYUS + MINUS + NUMS;
  const chars = [tomar(MAYUS), tomar(MINUS), tomar(NUMS)];
  while (chars.length < 12) chars.push(tomar(todo));
  for (let i = chars.length - 1; i > 0; i--) {
    const j = azar(i + 1);
    [chars[i], chars[j]] = [chars[j], chars[i]];
  }
  return chars.join("");
}

function fuerzaClave(clave: string) {
  const puntos =
    (clave.length >= 8 ? 1 : 0) +
    (/[A-Z]/.test(clave) ? 1 : 0) +
    (/[a-z]/.test(clave) ? 1 : 0) +
    (/[0-9]/.test(clave) ? 1 : 0);
  const texto = !clave ? "" : puntos <= 2 ? "Débil" : puntos === 3 ? "Media" : "Segura";
  return { puntos, texto };
}

type CampoUsuario = "tipo" | "documento" | "nombre" | "apellido" | "correo" | "telefono" | "fecha" | "clave";
const ORDEN_CAMPOS: CampoUsuario[] = ["tipo", "documento", "nombre", "apellido", "correo", "telefono", "fecha", "clave"];
const ETIQUETAS_CAMPOS_USUARIO: Record<CampoUsuario, string> = {
  tipo: "Tipo de documento",
  documento: "Número de documento",
  nombre: "Nombres",
  apellido: "Apellidos",
  correo: "Correo",
  telefono: "Teléfono",
  fecha: "Fecha de nacimiento",
  clave: "Contraseña",
};

/** Mensaje de error bajo un campo (solo se pinta cuando hay error). */
function ErrorCampo({ id, texto }: { id: string; texto?: string | null }) {
  if (!texto) return null;
  return <small id={id} className="usr-error" role="alert">{texto}</small>;
}

export function UsuarioModal({ modulo = "deportivo", esSuperAdmin = false, existentes = [], onClose, onCreado, notify }: {
  /** Panel desde el que se crea: define el rol por defecto y los roles extra que se pueden dar. */
  modulo?: "deportivo" | "social";
  esSuperAdmin?: boolean;
  /** Usuarios ya cargados en el panel: sirven para avisar de un correo repetido antes de enviar. */
  existentes?: Array<{ correo_u: string }>;
  onClose: () => void;
  /** Se llama cuando la cuenta ya se creó (el panel cierra el modal y recarga). */
  onCreado: () => Promise<void> | void;
  notify: Avisar;
}) {
  const esSocial = modulo === "social";
  const contextoBase: Contexto = esSocial ? "social" : "deportivo";
  const rolesExtra = ROLES.filter((r) =>
    (r.contextoBase === modulo || ROLES_BASE.includes(r.nombre))
    && (esSuperAdmin || !r.nombre.toLowerCase().startsWith("admin"))
  );
  const rolPorDefecto = esSocial ? "Cliente" : "Participante";

  const prefijoBorrador = `${DRAFT_PREFIX}usuario-nuevo:${modulo}:`;
  // La contraseña NO entra en el borrador: sessionStorage es legible por cualquier script de la página.
  const [datos, setDatos] = usePersistentState(`${prefijoBorrador}datos`, {
    tipo: "",
    documento: "",
    nombre: "",
    apellido: "",
    correo: "",
    telefono: "",
    fecha: "",
  });
  const [clave, setClave] = useState("");
  const form = useMemo(() => ({ ...datos, clave }), [datos, clave]);
  const [tocados, setTocados] = useState<Partial<Record<CampoUsuario, boolean>>>({});
  const [errorApi, setErrorApi] = useState<string | null>(null);
  const [rol, setRol] = usePersistentState(`${prefijoBorrador}rol`, ""); // "" = el rol por defecto que asigna el registro
  const [contexto, setContexto] = usePersistentState<Contexto>(`${prefijoBorrador}contexto`, contextoBase);
  const [verClave, setVerClave] = useState(false);
  const [copiada, setCopiada] = useState(false);
  const [guardando, setGuardando] = useState(false);
  // El registro exige aceptar términos y privacidad: el admin confirma que la persona los aceptó.
  const [aceptaTerminos, setAceptaTerminos] = useState(false);
  const [errorTerminos, setErrorTerminos] = useState(false);
  const [verTerminos, setVerTerminos] = useState(false);
  const formRef = useRef<HTMLFormElement>(null);
  const cerrar = () => { clearDrafts(prefijoBorrador); onClose(); };

  const set = (campo: CampoUsuario, valor: string) => {
    setErrorApi(null);
    if (campo === "clave") setClave(valor);
    else setDatos((d) => ({ ...d, [campo]: valor }));
  };
  const tocar = (campo: CampoUsuario) => setTocados((t) => (t[campo] ? t : { ...t, [campo]: true }));

  // Fecha más reciente permitida (10 años cumplidos) y más antigua razonable (120 años).
  const { fechaMaxima, fechaMinima } = useMemo(() => {
    const d = new Date();
    const max = new Date(d.getFullYear() - 10, d.getMonth(), d.getDate());
    const min = new Date(d.getFullYear() - 120, d.getMonth(), d.getDate());
    const iso = (x: Date) => `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, "0")}-${String(x.getDate()).padStart(2, "0")}`;
    return { fechaMaxima: iso(max), fechaMinima: iso(min) };
  }, []);

  const correosUsados = useMemo(
    () => new Set(existentes.map((u) => normalizarCorreo(u.correo_u ?? ""))),
    [existentes],
  );

  // Todas las reglas en un solo lugar: el mismo resultado sirve para pintar y para bloquear el envío.
  const errores: Record<CampoUsuario, string | null> = useMemo(() => {
    const doc = form.documento;
    const correo = form.correo.trim();
    return {
      tipo: form.tipo ? null : "Selecciona el tipo de documento.",
      documento: errorDocumento(form.tipo, doc),
      nombre: errorNombrePersona(form.nombre, "nombre"),
      apellido: errorNombrePersona(form.apellido, "apellido"),
      correo: errorCorreo(correo) ?? (correosUsados.has(normalizarCorreo(correo)) ? "Ya existe un usuario con este correo." : null),
      telefono: !form.telefono
        ? "Escribe el teléfono."
        : form.telefono.length < 7 || form.telefono.length > 15
          ? "El teléfono debe tener entre 7 y 15 dígitos."
          : null,
      fecha: errorFechaNacimiento(form.fecha, 10),
      clave: form.clave ? errorContrasena(form.clave) : "Escribe o genera una contraseña.",
    };
  }, [form, correosUsados]);

  const visible = (c: CampoUsuario) => (tocados[c] ? errores[c] : null);
  const claseCampo = (c: CampoUsuario) => (visible(c) ? "usr-invalido" : "");
  const ariaCampo = (c: CampoUsuario) => ({
    "aria-invalid": visible(c) ? true : undefined,
    "aria-describedby": visible(c) ? `usr-err-${c}` : undefined,
  });

  const fuerza = fuerzaClave(form.clave);

  const generar = () => {
    set("clave", generarClave());
    tocar("clave");
    setVerClave(true);
    setCopiada(false);
  };

  const copiar = async () => {
    if (!form.clave) return;
    try {
      await navigator.clipboard.writeText(form.clave);
      setCopiada(true);
      window.setTimeout(() => setCopiada(false), 1800);
    } catch {
      notify("No se pudo copiar. Selecciona la contraseña y cópiala a mano.");
    }
  };

  const enviar = async (e: React.FormEvent) => {
    e.preventDefault();
    if (guardando) return;

    const primerError = ORDEN_CAMPOS.find((c) => errores[c]);
    if (primerError) {
      // Se marcan todos los campos para que se vea qué falta, y se lleva el foco al primero.
      setTocados(Object.fromEntries(ORDEN_CAMPOS.map((c) => [c, true])));
      const faltantes = ORDEN_CAMPOS.filter((campo) => errores[campo]).map((campo) => (campo === "documento" ? reglaDocumento(form.tipo).etiqueta : ETIQUETAS_CAMPOS_USUARIO[campo]));
      notify(`Completa o corrige estos campos: ${faltantes.join(", ")}.`, "error");
      const el = formRef.current?.querySelector<HTMLElement>(`[data-campo="${primerError}"]`);
      el?.focus();
      return;
    }

    if (!aceptaTerminos) {
      setErrorTerminos(true);
      notify("Confirma que la persona aceptó los términos y condiciones y la política de privacidad.", "error");
      formRef.current?.querySelector<HTMLElement>("#usr-terminos")?.focus();
      return;
    }

    setGuardando(true);
    setErrorApi(null);
    try {
      const res = await userService.crear({
        tipo_documento_u: form.tipo,
        documento_u: parseInt(form.documento, 10),
        nombre_u: form.nombre.trim().replace(/\s{2,}/g, " "),
        apellido_u: form.apellido.trim().replace(/\s{2,}/g, " "),
        telefono_u: form.telefono,
        correo_u: normalizarCorreo(form.correo),
        fecha_nacimiento_u: form.fecha,
        contrasena_u: form.clave,
        acepta_terminos: true,
        acepta_privacidad: true,
        // El registro asigna el rol base según el contexto: cliente en social, participante en deportivo.
        contexto: esSocial ? "social" : rol && contexto === "social" ? "social" : "deportivo",
      });

      // Rol adicional elegido por el administrador (si no, queda el que da el registro).
      let aviso = "";
      const nuevoId = res.user?.id_u;
      if (rol && nuevoId) {
        try {
          await userService.asignarRol(nuevoId, rol, contexto);
        } catch {
          aviso = " Pero no se pudo asignar el rol extra: hazlo desde “Gestionar roles”.";
        }
      }
      notify(`Usuario ${form.nombre.trim()} creado.${aviso}`);
      clearDrafts(prefijoBorrador);
      await onCreado();
    } catch (err) {
      // El backend también valida (correo o documento repetidos, etc.): se deja el motivo dentro del formulario.
      const mensaje = err instanceof Error ? err.message : "No se pudo crear el usuario.";
      setErrorApi(mensaje);
      notify(mensaje);
    } finally {
      setGuardando(false);
    }
  };

  const eligioAdmin = rol === "adminDeportivo" || rol === "adminSocial";

  return (
    <ModalBase
      titulo="Nuevo usuario"
      subtitulo="Crea una cuenta con los mismos datos que pide el registro público."
      onClose={cerrar}
      cerrarFuera={false}
    >
      <form ref={formRef} className="modal-form" onSubmit={enviar} autoComplete="off" noValidate>
        <div className="form-grid">
          <label className={`admin-field ${claseCampo("tipo")}`}>
            <span>Tipo de documento</span>
            <select
              required
              data-campo="tipo"
              value={form.tipo}
              onChange={(e) => { set("tipo", e.target.value); set("documento", limpiarDocumento(e.target.value, form.documento)); tocar("tipo"); }}
              onBlur={() => tocar("tipo")}
              {...ariaCampo("tipo")}
            >
              <option value="">Selecciona</option>
              {TIPOS_DOCUMENTO.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}
            </select>
            <ErrorCampo id="usr-err-tipo" texto={visible("tipo")} />
          </label>
          <label className={`admin-field ${claseCampo("documento")}`}>
            <span>{reglaDocumento(form.tipo).etiqueta}</span>
            <input
              required
              data-campo="documento"
              inputMode={reglaDocumento(form.tipo).alfanumerico ? "text" : "numeric"}
              autoCapitalize="characters"
              maxLength={12}
              value={form.documento}
              onChange={(e) => set("documento", limpiarDocumento(form.tipo, e.target.value))}
              onBlur={() => tocar("documento")}
              placeholder={reglaDocumento(form.tipo).placeholder}
              {...ariaCampo("documento")}
            />
            <ErrorCampo id="usr-err-documento" texto={visible("documento")} />
          </label>
          <label className={`admin-field ${claseCampo("nombre")}`}>
            <span>Nombres</span>
            <input
              required
              data-campo="nombre"
              maxLength={50}
              autoComplete="off"
              value={form.nombre}
              onChange={(e) => set("nombre", capitalizar(soloLetras(e.target.value, 50).replace(/^\s+/, "").replace(/\s{2,}/g, " ")))}
              onBlur={() => tocar("nombre")}
              placeholder="Ej. Camila"
              {...ariaCampo("nombre")}
            />
            <ErrorCampo id="usr-err-nombre" texto={visible("nombre")} />
          </label>
          <label className={`admin-field ${claseCampo("apellido")}`}>
            <span>Apellidos</span>
            <input
              required
              data-campo="apellido"
              maxLength={50}
              autoComplete="off"
              value={form.apellido}
              onChange={(e) => set("apellido", capitalizar(soloLetras(e.target.value, 50).replace(/^\s+/, "").replace(/\s{2,}/g, " ")))}
              onBlur={() => tocar("apellido")}
              placeholder="Ej. Rojas"
              {...ariaCampo("apellido")}
            />
            <ErrorCampo id="usr-err-apellido" texto={visible("apellido")} />
          </label>
          <label className={`admin-field ${claseCampo("correo")}`}>
            <span>Correo electrónico</span>
            <input
              required
              data-campo="correo"
              type="email"
              maxLength={80}
              value={form.correo}
              onChange={(e) => set("correo", e.target.value.replace(/\s/g, ""))}
              onBlur={() => tocar("correo")}
              placeholder="nombre@correo.com"
              {...ariaCampo("correo")}
            />
            <ErrorCampo id="usr-err-correo" texto={visible("correo")} />
          </label>
          <label className={`admin-field ${claseCampo("telefono")}`}>
            <span>Teléfono</span>
            <input
              required
              data-campo="telefono"
              inputMode="tel"
              maxLength={15}
              value={form.telefono}
              onChange={(e) => set("telefono", soloDigitos(e.target.value, 15))}
              onBlur={() => tocar("telefono")}
              placeholder="Ej. 3101234567"
              {...ariaCampo("telefono")}
            />
            <ErrorCampo id="usr-err-telefono" texto={visible("telefono")} />
          </label>
          <label className={`admin-field ${claseCampo("fecha")}`}>
            <span>Fecha de nacimiento</span>
            <input
              required
              data-campo="fecha"
              type="date"
              min={fechaMinima}
              max={fechaMaxima}
              value={form.fecha}
              onChange={(e) => set("fecha", e.target.value)}
              onBlur={() => tocar("fecha")}
              {...ariaCampo("fecha")}
            />
            {visible("fecha")
              ? <ErrorCampo id="usr-err-fecha" texto={visible("fecha")} />
              : <small className="usr-ayuda">Debe tener al menos 10 años.</small>}
          </label>

          <div className={`admin-field usr-clave ${claseCampo("clave")}`}>
            <span>Contraseña</span>
            <div className="usr-clave-fila">
              <input
                required
                data-campo="clave"
                type={verClave ? "text" : "password"}
                autoComplete="new-password"
                maxLength={50}
                value={form.clave}
                onChange={(e) => { set("clave", e.target.value); setCopiada(false); }}
                onBlur={() => tocar("clave")}
                placeholder="Mín. 8 con mayúscula, minúscula y número"
                {...ariaCampo("clave")}
              />
              <button type="button" className="usr-mini" title={verClave ? "Ocultar la contraseña" : "Mostrar la contraseña"} aria-label={verClave ? "Ocultar la contraseña" : "Mostrar la contraseña"} onClick={() => setVerClave((v) => !v)}>
                {verClave ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
              <button type="button" className="usr-mini" title="Generar una contraseña segura" aria-label="Generar una contraseña segura" onClick={generar}>
                <Sparkles size={16} />
              </button>
              <button type="button" className="usr-mini" title="Copiar la contraseña" aria-label="Copiar la contraseña" disabled={!form.clave} onClick={copiar}>
                {copiada ? <Check size={16} /> : <Copy size={16} />}
              </button>
            </div>
            <div className="usr-fuerza" data-nivel={fuerza.puntos} aria-hidden="true">
              <i /><i /><i /><i />
              <small>{fuerza.texto}</small>
            </div>
            <ErrorCampo id="usr-err-clave" texto={visible("clave")} />
          </div>
        </div>

        <div className="usr-rol-inicial">
          <div className="usr-rol-inicial-head">
            <KeyRound size={16} />
            <div>
              <strong>Rol adicional (opcional)</strong>
              <small>Si no eliges ninguno, la cuenta queda como {rolPorDefecto}, el rol que asigna el registro.</small>
            </div>
          </div>
          <div className="usr-rol-inicial-campos">
            <label className="admin-field">
              <span>Rol</span>
              <select
                value={rol}
                onChange={(e) => {
                  setRol(e.target.value);
                  const base = rolesExtra.find((r) => r.nombre === e.target.value)?.contextoBase;
                  setContexto(base ?? contextoBase);
                }}
              >
                <option value="">Solo el rol por defecto ({rolPorDefecto})</option>
                {rolesExtra.map((r) => <option key={r.nombre} value={r.nombre}>{r.etiqueta}</option>)}
              </select>
            </label>
            <div className={`usr-contexto ${rol ? "" : "apagado"}`} role="radiogroup" aria-label="Contexto del rol">
              <span>Contexto</span>
              <div className="usr-segmentos">
                {CONTEXTOS.map((c) => (
                  <button
                    key={c.value}
                    type="button"
                    role="radio"
                    aria-checked={contexto === c.value}
                    title={`Contexto ${c.label.toLowerCase()}`}
                    className={contexto === c.value ? "activo" : ""}
                    onClick={() => setContexto(c.value)}
                  >
                    {c.label}
                  </button>
                ))}
              </div>
            </div>
          </div>
          {eligioAdmin && (
            <p className="usr-aviso alerta">Este usuario tendrá acceso de administración. Asígnalo solo a personas de confianza.</p>
          )}
        </div>

        <div className={`usr-terminos${errorTerminos && !aceptaTerminos ? " usr-invalido" : ""}`}>
          <input
            id="usr-terminos"
            type="checkbox"
            checked={aceptaTerminos}
            onChange={(e) => { setAceptaTerminos(e.target.checked); setErrorTerminos(false); }}
            aria-invalid={errorTerminos && !aceptaTerminos ? true : undefined}
          />
          <label htmlFor="usr-terminos">
            La persona aceptó los{" "}
            <button type="button" className="usr-link" title="Leer los términos y la política de privacidad" onClick={() => setVerTerminos(true)}>términos y condiciones y la política de privacidad</button>
            {" "}de SKYED.
          </label>
        </div>
        {errorTerminos && !aceptaTerminos && <small className="usr-error" role="alert">Este paso es obligatorio para crear la cuenta.</small>}

        {errorApi && <p className="usr-aviso alerta usr-error-api" role="alert">{errorApi}</p>}

        <div className="modal-actions">
          <button type="button" className="secondary-btn" title="Cerrar sin crear el usuario" onClick={cerrar}>Cancelar</button>
          <button type="submit" className="primary-btn" title="Crear la cuenta del usuario" disabled={guardando}>
            {guardando ? <Loader2 size={16} className="usr-girar" /> : <UserPlus size={16} />}
            {guardando ? "Creando..." : "Crear usuario"}
          </button>
        </div>
      </form>
      {verTerminos && createPortal(
        <div className={`usr-terminos-capa${esSocial ? " social" : ""}`}>
          <TermsModal
            isOpen
            variant={esSocial ? "social" : "deportivo"}
            onClose={() => setVerTerminos(false)}
            onAccept={() => { setAceptaTerminos(true); setErrorTerminos(false); setVerTerminos(false); }}
          />
        </div>,
        document.body,
      )}
    </ModalBase>
  );
}

/* ================================================================
   EDITAR USUARIO
================================================================ */

const RH = ["O+", "O-", "A+", "A-", "B+", "B-", "AB+", "AB-"];

/** Super administrador: rol propio o los dos roles de administrador a la vez (igual que el backend). */
export const esSuperAdminRoles = (roles: string[]) => {
  const r = roles.map((x) => x.toLowerCase());
  return r.some((x) => ["superadmin", "super_admin", "super admin", "admin", "administrador"].includes(x))
    || (r.includes("adminsocial") && r.includes("admindeportivo"));
};

/**
 * ¿Puede editar los datos de este usuario? A otros administradores solo los
 * edita el super administrador (el backend lo verifica igual).
 */
export function puedeEditarUsuario(u: UsuarioFila, yo: { id: number; roles: string[] }) {
  return u.id_u === yo.id || !esAdmin(u) || esSuperAdminRoles(yo.roles);
}

type CampoEdicion = "tipo" | "documento" | "nombre" | "apellido" | "correo" | "telefono" | "fecha";
const ORDEN_EDICION: CampoEdicion[] = ["tipo", "documento", "nombre", "apellido", "correo", "telefono", "fecha"];

interface FormEdicion {
  tipo: string;
  documento: string;
  nombre: string;
  apellido: string;
  correo: string;
  telefono: string;
  fecha: string;
  rh: string;
  estado: string;
}

export function EditarUsuarioModal({ usuarioId, yoId, existentes = [], puedeCambiarDocumento = false, onClose, onGuardado, notify }: {
  usuarioId: number;
  /** Solo el super administrador puede corregir el documento (el backend lo verifica igual). */
  puedeCambiarDocumento?: boolean;
  /** El administrador que edita: no puede desactivarse a sí mismo. */
  yoId: number;
  existentes?: Array<{ id_u: number; correo_u: string }>;
  onClose: () => void;
  /** Se llama cuando los cambios ya se guardaron (el panel cierra y recarga). */
  onGuardado: () => Promise<void> | void;
  notify: Avisar;
}) {
  const [original, setOriginal] = useState<FormEdicion | null>(null);
  const llaveBorrador = `${DRAFT_PREFIX}usuario-editar:${usuarioId}`;
  const [form, setForm] = usePersistentState<FormEdicion | null>(llaveBorrador, null);
  const [errorCarga, setErrorCarga] = useState<string | null>(null);
  const [tocados, setTocados] = useState<Partial<Record<CampoEdicion, boolean>>>({});
  const [errorApi, setErrorApi] = useState<string | null>(null);
  const [guardando, setGuardando] = useState(false);
  const formRef = useRef<HTMLFormElement>(null);
  const esYo = usuarioId === yoId;
  const cerrar = () => { clearDraft(llaveBorrador); onClose(); };

  // La lista del panel no trae todos los datos (documento, teléfono, fecha...): se piden aquí.
  useEffect(() => {
    let activo = true;
    userService.obtener(usuarioId)
      .then(({ user: u }) => {
        if (!activo) return;
        const datos: FormEdicion = {
          tipo: u.tipo_documento_u ?? "",
          documento: u.documento_u != null ? String(u.documento_u) : "",
          nombre: u.nombre_u ?? "",
          apellido: u.apellido_u ?? "",
          correo: u.correo_u ?? "",
          telefono: u.telefono_u ?? "",
          fecha: (u.fecha_nacimiento_u ?? "").slice(0, 10),
          rh: u.rh_u ?? "N/A",
          estado: u.estado_u ?? "activo",
        };
        setOriginal(datos);
        // Si quedó un borrador (recarga), se conserva lo que se había editado.
        setForm((actual) => actual ?? datos);
      })
      .catch((err) => { if (activo) setErrorCarga(err instanceof Error ? err.message : "No se pudieron cargar los datos del usuario."); });
    return () => { activo = false; };
  }, [usuarioId]);

  const { fechaMaxima, fechaMinima } = useMemo(() => {
    const d = new Date();
    const iso = (x: Date) => `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, "0")}-${String(x.getDate()).padStart(2, "0")}`;
    return {
      fechaMaxima: iso(new Date(d.getFullYear() - 10, d.getMonth(), d.getDate())),
      fechaMinima: iso(new Date(d.getFullYear() - 120, d.getMonth(), d.getDate())),
    };
  }, []);

  const correosDeOtros = useMemo(
    () => new Set(existentes.filter((u) => u.id_u !== usuarioId).map((u) => normalizarCorreo(u.correo_u ?? ""))),
    [existentes, usuarioId],
  );

  const errores: Record<CampoEdicion, string | null> = useMemo(() => {
    if (!form) return { tipo: null, documento: null, nombre: null, apellido: null, correo: null, telefono: null, fecha: null };
    const doc = form.documento;
    const correo = form.correo.trim();
    return {
      // Si no puede cambiar el documento no se valida (queda como está guardado).
      tipo: !puedeCambiarDocumento || form.tipo ? null : "Selecciona el tipo de documento.",
      documento: puedeCambiarDocumento ? errorDocumento(form.tipo, doc) : null,
      nombre: errorNombrePersona(form.nombre, "nombre"),
      apellido: errorNombrePersona(form.apellido, "apellido"),
      correo: errorCorreo(correo) ?? (correosDeOtros.has(normalizarCorreo(correo)) ? "Ya existe otro usuario con este correo." : null),
      telefono: !form.telefono
        ? "Escribe el teléfono."
        : form.telefono.length < 7 || form.telefono.length > 15 ? "El teléfono debe tener entre 7 y 15 dígitos." : null,
      fecha: errorFechaNacimiento(form.fecha, 10),
    };
  }, [form, correosDeOtros, puedeCambiarDocumento]);

  const set = (campo: keyof FormEdicion, valor: string) => {
    setErrorApi(null);
    setForm((f) => (f ? { ...f, [campo]: valor } : f));
  };
  const tocar = (campo: CampoEdicion) => setTocados((t) => (t[campo] ? t : { ...t, [campo]: true }));
  const visible = (c: CampoEdicion) => (tocados[c] ? errores[c] : null);
  const claseCampo = (c: CampoEdicion) => (visible(c) ? "usr-invalido" : "");
  const ariaCampo = (c: CampoEdicion) => ({
    "aria-invalid": visible(c) ? true : undefined,
    "aria-describedby": visible(c) ? `usr-ed-err-${c}` : undefined,
  });

  // Solo se envía lo que cambió.
  const cambios = useMemo(() => {
    if (!form || !original) return {};
    const datos: Record<string, unknown> = {};
    if (puedeCambiarDocumento && form.tipo !== original.tipo) datos.tipo_documento_u = form.tipo;
    if (puedeCambiarDocumento && form.documento !== original.documento) datos.documento_u = reglaDocumento(form.tipo).alfanumerico ? form.documento : parseInt(form.documento, 10);
    if (form.nombre.trim() !== original.nombre) datos.nombre_u = form.nombre.trim().replace(/\s{2,}/g, " ");
    if (form.apellido.trim() !== original.apellido) datos.apellido_u = form.apellido.trim().replace(/\s{2,}/g, " ");
    if (normalizarCorreo(form.correo) !== normalizarCorreo(original.correo)) datos.correo_u = normalizarCorreo(form.correo);
    if (form.telefono !== original.telefono) datos.telefono_u = form.telefono;
    if (form.fecha !== original.fecha) datos.fecha_nacimiento_u = form.fecha;
    if (form.rh !== original.rh) datos.rh_u = form.rh;
    if (form.estado !== original.estado) datos.estado_u = form.estado;
    return datos;
  }, [form, original]);
  const hayCambios = Object.keys(cambios).length > 0;

  const enviar = async (e: React.FormEvent) => {
    e.preventDefault();
    if (guardando || !form) return;

    const primerError = ORDEN_EDICION.find((c) => errores[c]);
    if (primerError) {
      setTocados(Object.fromEntries(ORDEN_EDICION.map((c) => [c, true])));
      const faltantes = ORDEN_EDICION.filter((campo) => errores[campo]).map((campo) => (campo === "documento" ? reglaDocumento(form.tipo).etiqueta : ETIQUETAS_CAMPOS_USUARIO[campo]));
      notify(`Completa o corrige estos campos: ${faltantes.join(", ")}.`, "error");
      formRef.current?.querySelector<HTMLElement>(`[data-campo="${primerError}"]`)?.focus();
      return;
    }
    if (!hayCambios) {
      notify("No hay cambios para guardar.", "error");
      return;
    }

    setGuardando(true);
    setErrorApi(null);
    try {
      await userService.actualizar(usuarioId, cambios);
      notify(cambios.estado_u === "inactivo"
        ? `Datos de ${form.nombre.trim()} guardados. La cuenta quedó inactiva y se cerraron sus sesiones.`
        : `Datos de ${form.nombre.trim()} guardados.`);
      clearDraft(llaveBorrador);
      await onGuardado();
    } catch (err) {
      const mensaje = err instanceof Error ? err.message : "No se pudieron guardar los cambios.";
      setErrorApi(mensaje);
      notify(mensaje, "error");
    } finally {
      setGuardando(false);
    }
  };

  return (
    <ModalBase
      titulo="Editar usuario"
      subtitulo="Corrige los datos de la cuenta. La contraseña no se cambia aquí: la persona usa «¿Olvidaste tu contraseña?»."
      onClose={cerrar}
      cerrarFuera={false}
    >
      {!form ? (
        <div className="usr-cargando-edicion" role={errorCarga ? "alert" : "status"}>
          {errorCarga ?? <><Loader2 size={18} className="usr-girar" /> Cargando datos del usuario…</>}
        </div>
      ) : (
        <form ref={formRef} className="modal-form" onSubmit={enviar} autoComplete="off" noValidate>
          <div className="form-grid">
            <label className={`admin-field ${claseCampo("tipo")}`}>
              <span>Tipo de documento</span>
              <select data-campo="tipo" value={form.tipo} disabled={!puedeCambiarDocumento} title={puedeCambiarDocumento ? undefined : "Solo el super administrador puede cambiar el documento"} onChange={(e) => { set("tipo", e.target.value); set("documento", limpiarDocumento(e.target.value, form.documento)); tocar("tipo"); }} onBlur={() => tocar("tipo")} {...ariaCampo("tipo")}>
                <option value="">Selecciona</option>
                {TIPOS_DOCUMENTO.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}
                {form.tipo && !TIPOS_DOCUMENTO.some((t) => t.value === form.tipo) && <option value={form.tipo}>{form.tipo}</option>}
              </select>
              <ErrorCampo id="usr-ed-err-tipo" texto={visible("tipo")} />
            </label>
            <label className={`admin-field ${claseCampo("documento")}`}>
              <span>{reglaDocumento(form.tipo).etiqueta}</span>
              <input data-campo="documento" readOnly={!puedeCambiarDocumento} aria-readonly={!puedeCambiarDocumento || undefined} title={puedeCambiarDocumento ? undefined : "Solo el super administrador puede cambiar el documento"} inputMode={reglaDocumento(form.tipo).alfanumerico ? "text" : "numeric"} autoCapitalize="characters" maxLength={12} placeholder={reglaDocumento(form.tipo).placeholder} value={form.documento} onChange={(e) => set("documento", limpiarDocumento(form.tipo, e.target.value))} onBlur={() => tocar("documento")} {...ariaCampo("documento")} />
              <ErrorCampo id="usr-ed-err-documento" texto={visible("documento")} />
              {!puedeCambiarDocumento && <small className="field-hint">Solo el super administrador puede cambiar el documento.</small>}
            </label>
            <label className={`admin-field ${claseCampo("nombre")}`}>
              <span>Nombres</span>
              <input data-campo="nombre" maxLength={50} value={form.nombre} onChange={(e) => set("nombre", capitalizar(soloLetras(e.target.value, 50).replace(/^\s+/, "").replace(/\s{2,}/g, " ")))} onBlur={() => tocar("nombre")} {...ariaCampo("nombre")} />
              <ErrorCampo id="usr-ed-err-nombre" texto={visible("nombre")} />
            </label>
            <label className={`admin-field ${claseCampo("apellido")}`}>
              <span>Apellidos</span>
              <input data-campo="apellido" maxLength={50} value={form.apellido} onChange={(e) => set("apellido", capitalizar(soloLetras(e.target.value, 50).replace(/^\s+/, "").replace(/\s{2,}/g, " ")))} onBlur={() => tocar("apellido")} {...ariaCampo("apellido")} />
              <ErrorCampo id="usr-ed-err-apellido" texto={visible("apellido")} />
            </label>
            <label className={`admin-field ${claseCampo("correo")}`}>
              <span>Correo electrónico</span>
              <input data-campo="correo" type="email" maxLength={80} value={form.correo} onChange={(e) => set("correo", e.target.value.replace(/\s/g, ""))} onBlur={() => tocar("correo")} {...ariaCampo("correo")} />
              <ErrorCampo id="usr-ed-err-correo" texto={visible("correo")} />
            </label>
            <label className={`admin-field ${claseCampo("telefono")}`}>
              <span>Teléfono</span>
              <input data-campo="telefono" inputMode="tel" maxLength={15} value={form.telefono} onChange={(e) => set("telefono", soloDigitos(e.target.value, 15))} onBlur={() => tocar("telefono")} {...ariaCampo("telefono")} />
              <ErrorCampo id="usr-ed-err-telefono" texto={visible("telefono")} />
            </label>
            <label className={`admin-field ${claseCampo("fecha")}`}>
              <span>Fecha de nacimiento</span>
              <input data-campo="fecha" type="date" min={fechaMinima} max={fechaMaxima} value={form.fecha} onChange={(e) => set("fecha", e.target.value)} onBlur={() => tocar("fecha")} {...ariaCampo("fecha")} />
              <ErrorCampo id="usr-ed-err-fecha" texto={visible("fecha")} />
            </label>
            <label className="admin-field">
              <span>Tipo de sangre (RH)</span>
              <select value={form.rh} onChange={(e) => set("rh", e.target.value)}>
                <option value="N/A">Sin registrar</option>
                {RH.map((r) => <option key={r} value={r}>{r}</option>)}
              </select>
            </label>
            <label className="admin-field">
              <span>Estado de la cuenta</span>
              <select value={form.estado} disabled={esYo} onChange={(e) => set("estado", e.target.value)} title={esYo ? "No puedes desactivar tu propia cuenta" : "Activa o desactiva la cuenta"}>
                <option value="activo">Activo</option>
                <option value="inactivo">Inactivo</option>
              </select>
              {form.estado === "inactivo" && original?.estado !== "inactivo" && (
                <small className="usr-ayuda">No podrá iniciar sesión y se cerrarán sus sesiones abiertas.</small>
              )}
            </label>
          </div>

          {errorApi && <p className="usr-aviso alerta usr-error-api" role="alert">{errorApi}</p>}

          <div className="modal-actions">
            <button type="button" className="secondary-btn" title="Cerrar sin guardar" onClick={cerrar}>Cancelar</button>
            <button type="submit" className="primary-btn" title="Guardar los cambios del usuario" disabled={guardando || !hayCambios}>
              {guardando ? <Loader2 size={16} className="usr-girar" /> : <Save size={16} />}
              {guardando ? "Guardando..." : "Guardar cambios"}
            </button>
          </div>
        </form>
      )}
    </ModalBase>
  );
}