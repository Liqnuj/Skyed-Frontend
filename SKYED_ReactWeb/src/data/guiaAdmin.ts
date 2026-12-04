/**
 * Contenido de la "Guía del panel" de los administradores (components/shared/GuiaAdmin.tsx).
 *
 * Las capturas están en public/assets/guia/ y los marcadores (x, y en % de la
 * imagen) se calcularon sobre ellas con un script de Playwright, así que caen
 * encima del botón que explican. Si cambia el diseño del panel, hay que volver
 * a tomar las capturas.
 */

export type ModuloGuia = 'deportivo' | 'social';

export interface Marcador {
  x: number;
  y: number;
  titulo: string;
  texto: string;
}

export interface Captura {
  id: string;
  titulo: string;
  descripcion: string;
  imagen: string;
  /** Sección del panel a la que lleva el botón "Ir a esta sección". */
  seccion?: string;
  marcadores: Marcador[];
}

export interface SeccionGuia {
  seccion: string;
  nombre: string;
  texto: string;
}

export interface TareaGuia {
  titulo: string;
  seccion?: string;
  pasos: string[];
  nota?: string;
}

export interface Guia {
  capturas: Captura[];
  secciones: SeccionGuia[];
  tareas: TareaGuia[];
}

const img = (id: string) => `/assets/guia/${id}.jpg`;

/* ======================================================================= */
/*  SKYED Deportivo                                                         */
/* ======================================================================= */
const deportivo: Guia = {
  capturas: [
    {
      id: 'dep-panel',
      titulo: 'Así está organizado el panel',
      descripcion: 'Lo que ves al entrar. Pasa el mouse por los números para ubicar cada parte.',
      imagen: img('dep-panel'),
      seccion: 'inicio',
      marcadores: [
        { x: 8.89, y: 23.44, titulo: 'Menú lateral', texto: 'Todas las secciones del panel. El número de la derecha indica cuántos registros hay en cada una.' },
        { x: 2.71, y: 4.1, titulo: 'Mostrar u ocultar el menú', texto: 'Esconde el menú lateral para tener más espacio (en celular lo abre y lo cierra).' },
        { x: 29.61, y: 16.86, titulo: 'Sección actual', texto: 'El título te dice siempre en qué parte del panel estás.' },
        { x: 97.29, y: 4.1, titulo: 'Salir del panel', texto: 'La flecha lleva a la página pública de SKYED Deportivo y la casita al inicio principal.' },
        { x: 9.77, y: 94.4, titulo: 'Tu cuenta', texto: 'Tu nombre y correo. El ícono de la derecha cierra la sesión de forma segura.' },
        { x: 96.27, y: 93.36, titulo: 'Accesibilidad', texto: 'Tamaño de letra, modo oscuro, alto contraste, letra para dislexia y lector en voz alta.' },
      ],
    },
    {
      id: 'dep-eventos',
      titulo: 'Eventos',
      descripcion: 'Crea, edita y sigue los eventos deportivos.',
      imagen: img('dep-eventos'),
      seccion: 'eventos',
      marcadores: [
        { x: 85.14, y: 16.28, titulo: 'Buscar', texto: 'Escribe parte del nombre para encontrar un evento al instante.' },
        { x: 22.11, y: 33.4, titulo: 'Filtros', texto: 'Por categoría (ruta, MTB, gravel…), estado, fecha y cupos.' },
        { x: 83.11, y: 26.76, titulo: 'Exportar', texto: 'Descarga la lista en PDF o Excel.' },
        { x: 92.9, y: 26.76, titulo: 'Nuevo evento', texto: 'Abre el formulario para crear un evento (la fecha debe ser desde mañana).' },
        { x: 95.12, y: 47.66, titulo: 'Acciones de cada evento', texto: 'Ver el resumen (inscritos, dinero, asistencia), editar, finalizar (bandera), categorías y eliminar.' },
      ],
    },
    {
      id: 'dep-inscripciones',
      titulo: 'Inscripciones y pagos',
      descripcion: 'Revisa quién se inscribió y valida los pagos.',
      imagen: img('dep-inscripciones'),
      seccion: 'inscripciones',
      marcadores: [
        { x: 22.11, y: 33.4, titulo: 'Filtros', texto: 'Por estado del pago (pendiente, confirmado, rechazado), evento y método de pago.' },
        { x: 93.05, y: 45.64, titulo: 'Ver y validar', texto: 'Abre la inscripción con su comprobante para confirmar o rechazar el pago.' },
        { x: 93.8, y: 26.76, titulo: 'Exportar', texto: 'Lista de inscritos en PDF o Excel.' },
      ],
    },
    {
      id: 'dep-acceso',
      titulo: 'Control de acceso (día del evento)',
      descripcion: 'Valida la entrada de los participantes y la entrega de kits.',
      imagen: img('dep-acceso'),
      seccion: 'acceso',
      marcadores: [
        { x: 35.17, y: 49.87, titulo: 'Código del QR', texto: 'Escribe o pega el código de "Mi entrada" del participante y pulsa Validar.' },
        { x: 28.05, y: 56.51, titulo: 'Escanear con la cámara', texto: 'Usa la cámara del celular o del computador para leer el QR.' },
        { x: 35.17, y: 93.1, titulo: 'Retiro del kit', texto: 'Con el código KIT- del participante ves quién retira y qué talla le corresponde.' },
      ],
    },
    {
      id: 'dep-resultados',
      titulo: 'Resultados',
      descripcion: 'Publica tiempos y posiciones.',
      imagen: img('dep-resultados'),
      seccion: 'resultados',
      marcadores: [
        { x: 78.58, y: 26.76, titulo: 'Resultados por evento', texto: 'Escribe los tiempos de todos los inscritos a la vez: el podio de cada categoría se calcula solo.' },
        { x: 89.94, y: 45.64, titulo: 'Editar o eliminar', texto: 'Corrige el tiempo o el estado de un resultado puntual.' },
      ],
    },
    {
      id: 'dep-copias',
      titulo: 'Copias de seguridad',
      descripcion: 'Respalda toda la plataforma en un archivo.',
      imagen: img('dep-copias'),
      seccion: 'copias',
      marcadores: [
        { x: 30.53, y: 43.81, titulo: 'Lo que incluye', texto: 'La copia es general: Deportivo, Social y el sistema, con el total de registros.' },
        { x: 36.36, y: 54.77, titulo: 'Crear y descargar', texto: 'Crea la copia, la guarda en el servidor y la descarga en tu equipo.' },
      ],
    },
  ],
  secciones: [
    { seccion: 'inicio', nombre: 'Inicio', texto: 'Resumen: eventos activos, cupos, inscripciones, pagos por validar, ingresos y próximos eventos.' },
    { seccion: 'eventos', nombre: 'Eventos', texto: 'Crear, editar, finalizar y eliminar eventos, con imagen, kit, precio, cupos y categorías.' },
    { seccion: 'usuarios', nombre: 'Usuarios', texto: 'Participantes de Deportivo: crear, editar, activar o desactivar cuentas.' },
    { seccion: 'inscripciones', nombre: 'Inscripciones y pagos', texto: 'Ver inscritos e invitados, revisar comprobantes y confirmar o rechazar pagos.' },
    { seccion: 'acceso', nombre: 'Control de acceso', texto: 'El día del evento: validar el QR de entrada y la entrega de kits.' },
    { seccion: 'kits', nombre: 'Kits', texto: 'Kits con su contenido, precio, imagen y cantidades por talla.' },
    { seccion: 'patrocinadores', nombre: 'Patrocinadores', texto: 'Marcas que apoyan los eventos y su aporte.' },
    { seccion: 'resultados', nombre: 'Resultados', texto: 'Tiempos, posiciones por categoría y premios.' },
    { seccion: 'pqr', nombre: 'PQRS', texto: 'Peticiones, quejas, reclamos y sugerencias de los participantes, por fases.' },
    { seccion: 'reportes', nombre: 'Reportes', texto: 'Reportes personalizados en PDF y Excel.' },
    { seccion: 'rutas', nombre: 'Rutas', texto: 'Rutas de cada evento con su archivo GPX, distancia y desnivel.' },
    { seccion: 'estaciones', nombre: 'Estaciones', texto: 'Puntos de hidratación, primeros auxilios, control y meta en el mapa.' },
    { seccion: 'asistentes', nombre: 'Asistentes', texto: 'Personas que te ayudan, con permiso de ver, editar o eliminar por sección.' },
    { seccion: 'copias', nombre: 'Copias de seguridad', texto: 'Copia general de todos los datos (restaurar: solo el super administrador).' },
    { seccion: 'ajustes', nombre: 'Ajustes', texto: 'Tus datos, contraseña, foto y qué avisos quieres recibir.' },
  ],
  tareas: [
    {
      titulo: 'Crear un evento deportivo',
      seccion: 'eventos',
      pasos: [
        'Entra a Eventos y pulsa "Nuevo evento".',
        'Escribe el nombre, la categoría, la fecha (desde mañana), la hora, el lugar, el precio y los cupos.',
        'Sube la imagen del evento y, si tiene, elige el kit.',
        'Guarda. Luego, en la fila del evento, agrega las categorías (Élite, Damas, Máster…).',
        'En Rutas sube el archivo GPX y en Estaciones marca los puntos de la ruta.',
      ],
    },
    {
      titulo: 'Validar el pago de una inscripción',
      seccion: 'inscripciones',
      pasos: [
        'Entra a Inscripciones y pagos y filtra por "Pendiente".',
        'Pulsa el ojo de la inscripción para ver el comprobante.',
        'Si el pago es correcto pulsa Confirmar: se activa el QR del participante y le llega un correo.',
        'Si no, pulsa Rechazar: el cupo vuelve a quedar libre.',
      ],
    },
    {
      titulo: 'Recibir participantes el día del evento',
      seccion: 'acceso',
      pasos: [
        'Entra a Control de acceso.',
        'Pide al participante su QR de "Mi entrada" y escanéalo con la cámara o escribe el código.',
        'Pulsa Validar: verás si puede ingresar. Cada QR sirve una vez por persona.',
        'Para el kit, usa el código KIT-: el sistema muestra quién lo retira y su talla.',
      ],
    },
    {
      titulo: 'Publicar los resultados',
      seccion: 'resultados',
      pasos: [
        'Entra a Resultados y pulsa "Resultados por evento".',
        'Elige el evento: aparecen todos los inscritos confirmados agrupados por categoría.',
        'Escribe cada tiempo en formato HH:MM:SS (o marca Descalificado).',
        'Pulsa "Publicar resultados oficiales": las posiciones y el podio se calculan solos y los participantes reciben un aviso.',
      ],
    },
    {
      titulo: 'Finalizar un evento',
      seccion: 'eventos',
      pasos: [
        'Desde el día del evento, en la fila del evento aparece la bandera "Finalizar evento".',
        'Confirma: el evento queda Finalizado y ya no recibe inscripciones.',
      ],
      nota: 'Los eventos cuya fecha ya pasó se finalizan solos cada noche.',
    },
    {
      titulo: 'Responder una PQRS',
      seccion: 'pqr',
      pasos: [
        'Entra a PQRS y abre la solicitud.',
        'Muévela de fase: Enviado → En revisión → En proceso.',
        'Escribe la respuesta: la PQRS pasa a Resuelto y el usuario recibe un aviso.',
        'El usuario puede seguir escribiendo hasta que la cierre como resuelta.',
      ],
    },
    {
      titulo: 'Dar acceso a un asistente',
      seccion: 'asistentes',
      pasos: [
        'Entra a Asistentes y pulsa "Agregar asistente".',
        'Escribe sus datos y elige, por sección, si puede ver, editar o eliminar.',
        'Guarda: el asistente entra con su correo y solo ve lo que le habilitaste.',
      ],
    },
    {
      titulo: 'Crear una copia de seguridad',
      seccion: 'copias',
      pasos: [
        'Entra a Copias de seguridad y pulsa "Crear y descargar copia".',
        'Guarda el archivo .zip en un lugar seguro.',
        'Solo el super administrador puede restaurarla: se borran los datos actuales y se reemplazan por los de la copia.',
      ],
    },
  ],
};

/* ======================================================================= */
/*  SKYED Social                                                            */
/* ======================================================================= */
const social: Guia = {
  capturas: [
    {
      id: 'soc-panel',
      titulo: 'Así está organizado el panel',
      descripcion: 'Lo que ves al entrar. Pasa el mouse por los números para ubicar cada parte.',
      imagen: img('soc-panel'),
      seccion: 'inicio',
      marcadores: [
        { x: 8.89, y: 23.44, titulo: 'Menú lateral', texto: 'Todas las secciones del panel. El número indica cuántos registros hay en cada una.' },
        { x: 32, y: 18.06, titulo: 'Sección actual', texto: 'El título te dice siempre en qué parte del panel estás.' },
        { x: 8.89, y: 94.4, titulo: 'Tu cuenta', texto: 'Tu nombre y correo. El ícono de la derecha cierra la sesión.' },
      ],
    },
    {
      id: 'soc-reservas',
      titulo: 'Reservas y cotizaciones',
      descripcion: 'Todas las cotizaciones que envían los clientes.',
      imagen: img('soc-reservas'),
      seccion: 'reservas',
      marcadores: [
        { x: 26.21, y: 37.68, titulo: 'Buscar', texto: 'Por cliente, correo, teléfono, lugar, nombre o número de reserva.' },
        { x: 63.32, y: 37.68, titulo: 'Filtros', texto: 'Por estado, etapa, tipo de evento, lugar, responsable y fechas.' },
        { x: 22.18, y: 63.01, titulo: 'Cada reserva', texto: 'Cliente, evento, fecha, lugar, invitados, estado y responsable.' },
        { x: 95.31, y: 60.47, titulo: 'Ver', texto: 'Abre el detalle para gestionarla por etapas.' },
      ],
    },
    {
      id: 'soc-pqr',
      titulo: 'PQRS',
      descripcion: 'Solicitudes de los clientes con su fase y plazo.',
      imagen: img('soc-pqr'),
      seccion: 'pqr',
      marcadores: [
        { x: 92.87, y: 26.74, titulo: 'Exportar', texto: 'Lista de PQRS en PDF o Excel.' },
        { x: 22.18, y: 60.83, titulo: 'Cada PQRS', texto: 'Quién la envió, el asunto, la fase y si el plazo de respuesta está por vencer o vencido.' },
      ],
    },
    {
      id: 'soc-lugares',
      titulo: 'Lugares',
      descripcion: 'Salones, haciendas y terrazas que ofrece SKYED Social.',
      imagen: img('soc-lugares'),
      seccion: 'lugares',
      marcadores: [
        { x: 92.63, y: 26.74, titulo: 'Nuevo lugar', texto: 'Agrega un lugar con foto, capacidad, precio de referencia y servicios.' },
        { x: 89.36, y: 42.76, titulo: 'Editar o eliminar', texto: 'Cambia los datos de un lugar o quítalo del catálogo.' },
      ],
    },
  ],
  secciones: [
    { seccion: 'inicio', nombre: 'Inicio', texto: 'Resumen: usuarios, eventos, reservas, ingresos confirmados, agenda y alertas de contacto.' },
    { seccion: 'eventos', nombre: 'Eventos', texto: 'Galería de eventos realizados que ven los clientes (bodas, XV años…).' },
    { seccion: 'reservas', nombre: 'Reservas', texto: 'Cotizaciones de los clientes: gestionarlas por etapas, servicios, contacto y confirmación.' },
    { seccion: 'usuarios', nombre: 'Usuarios', texto: 'Clientes de Social: crear, editar, activar o desactivar cuentas.' },
    { seccion: 'pqr', nombre: 'PQRS', texto: 'Peticiones, quejas, reclamos y sugerencias, con plazos de respuesta.' },
    { seccion: 'lugares', nombre: 'Lugares', texto: 'Salones y espacios con foto, capacidad, precio y servicios.' },
    { seccion: 'servicios', nombre: 'Servicios', texto: 'Catering, DJ, fotografía, decoración y demás servicios.' },
    { seccion: 'reportes', nombre: 'Reportes', texto: 'Reportes personalizados en PDF y Excel.' },
    { seccion: 'asistentes', nombre: 'Asistentes', texto: 'Personas que te ayudan, con permisos por sección.' },
    { seccion: 'copias', nombre: 'Copias de seguridad', texto: 'Copia general de todos los datos (restaurar: solo el super administrador).' },
    { seccion: 'ajustes', nombre: 'Ajustes', texto: 'Tus datos, contraseña, foto y avisos.' },
  ],
  tareas: [
    {
      titulo: 'Atender una cotización nueva',
      seccion: 'reservas',
      pasos: [
        'Entra a Reservas: las nuevas aparecen con la etapa "Nueva". También te llega por WhatsApp de logística.',
        'Pulsa Ver para abrir el detalle: tipo de evento (o el que escribió en "Otro"), fecha, invitados, presupuesto y lo que imagina.',
        'Asigna un responsable y un lugar, y muévela a "En revisión" o "Contactando usuario".',
        'Registra cada contacto (WhatsApp, llamada o correo) para que el equipo sepa qué se habló.',
      ],
    },
    {
      titulo: 'Confirmar una reserva',
      seccion: 'reservas',
      pasos: [
        'En el detalle, define la fecha confirmada, el horario y el total acordado.',
        'Confirma los servicios que se van a prestar.',
        'Cambia el estado a Confirmada: el cliente recibe un aviso.',
      ],
      nota: 'Una vez confirmada, el cliente ya no puede cancelarla ni pedir devoluciones (se le avisa antes de enviar la cotización).',
    },
    {
      titulo: 'Cerrar una reserva cuando pasa el evento',
      seccion: 'reservas',
      pasos: [
        'Después del evento, cambia el estado a Completada.',
        'El cliente podrá dejar su reseña, que se publica en la página de SKYED Social.',
      ],
    },
    {
      titulo: 'Responder una PQRS',
      seccion: 'pqr',
      pasos: [
        'Entra a PQRS y abre la solicitud (las vencidas salen marcadas en rojo).',
        'Muévela de fase: Enviado → En revisión → En proceso.',
        'Escribe la respuesta: pasa a Resuelto y el cliente recibe un aviso.',
        'El cliente puede seguir escribiendo hasta cerrarla como resuelta.',
      ],
    },
    {
      titulo: 'Agregar un lugar o un servicio',
      seccion: 'lugares',
      pasos: [
        'Entra a Lugares y pulsa "Nuevo Lugar" (o a Servicios y "Nuevo servicio").',
        'Escribe el nombre, la descripción, la capacidad y el precio de referencia, y sube la foto.',
        'Marca los servicios que ofrece ese lugar y guarda.',
      ],
    },
    {
      titulo: 'Publicar un evento en la galería',
      seccion: 'eventos',
      pasos: [
        'Entra a Eventos y pulsa "Nuevo evento social".',
        'Elige el tipo de evento y el lugar, escribe la descripción y sube la foto.',
        'Déjalo Activo para que lo vean los clientes.',
      ],
    },
    {
      titulo: 'Crear una copia de seguridad',
      seccion: 'copias',
      pasos: [
        'Entra a Copias de seguridad y pulsa "Crear y descargar copia".',
        'Guarda el archivo .zip en un lugar seguro.',
        'Solo el super administrador puede restaurarla: se borran los datos actuales y se reemplazan por los de la copia.',
      ],
    },
  ],
};

export const GUIAS: Record<ModuloGuia, Guia> = { deportivo, social };
