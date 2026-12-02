const KEY = 'skyed_ultimo_contexto';

export type SiteContext = 'deportivo' | 'social';

export function setSiteContext(contexto: SiteContext) {
  localStorage.setItem(KEY, contexto);
}

export function getSiteContext(): SiteContext {
  const valor = localStorage.getItem(KEY);
  return valor === 'social' ? 'social' : 'deportivo'; // 'deportivo' es el valor por defecto
}

/**
 * Ruta del perfil al que debe ir un usuario ya logueado: el administrador va a su
 * panel; los demás al perfil del último módulo (social o deportivo) que visitaron.
 */
export function rutaPerfil(esAdmin = false): string {
  return esAdmin ? '/admin' : `/${getSiteContext()}/perfil`;
}
