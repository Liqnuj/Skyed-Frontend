/**
 * Búsqueda de los paneles de administración.
 *
 * Antes cada tabla buscaba el texto exacto ("texto.includes(busqueda)"), así
 * que "maria" no encontraba a "María", "perez juan" no encontraba a "Juan
 * Pérez" y un espacio de más al final dejaba la tabla vacía.
 *
 * Ahora: sin distinguir mayúsculas ni tildes, y cada palabra escrita debe
 * aparecer en algún campo, en cualquier orden.
 */

/** Minúsculas, sin tildes y con espacios simples. */
export function normalizarBusqueda(texto: string): string {
  return texto
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim();
}

/** true si todas las palabras de `consulta` aparecen en `texto` (consulta vacía = todo coincide). */
export function coincideBusqueda(texto: string, consulta: string): boolean {
  const palabras = normalizarBusqueda(consulta).split(' ').filter(Boolean);
  if (palabras.length === 0) return true;
  const base = normalizarBusqueda(texto);
  return palabras.every((p) => base.includes(p));
}

/** Une los campos de una fila (ignora vacíos) para pasarlos a coincideBusqueda. */
export function textoBuscable(...campos: Array<string | number | null | undefined>): string {
  return campos.filter((c) => c !== null && c !== undefined && c !== '').join(' ');
}
