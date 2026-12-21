/**
 * Helpers para leer respuestas del backend que pueden venir como array plano o como
 * `{ items, total, page, limit, pages }` (o `{ solicitudes, total, totalPages }`).
 */

export type RespuestaLista<T> = T[] | { items?: T[] } | { solicitudes?: T[] } | null | undefined;

/** Devuelve siempre un array, sin importar cómo llegó la lista. */
export function leerItems<T>(respuesta: RespuestaLista<T>): T[] {
  if (Array.isArray(respuesta)) return respuesta;
  if (respuesta && 'items' in respuesta && Array.isArray(respuesta.items)) return respuesta.items;
  if (respuesta && 'solicitudes' in respuesta && Array.isArray(respuesta.solicitudes)) {
    return respuesta.solicitudes;
  }
  return [];
}

/** Tope de seguridad para no entrar en un bucle si el servidor responde algo raro. */
const MAX_PAGINAS = 100;

/**
 * Pide todas las páginas de un listado paginado y devuelve los items juntos.
 * `pedirPagina` recibe el número de página y devuelve los items y el total de páginas.
 */
export async function recorrerPaginas<T>(
  pedirPagina: (page: number) => Promise<{ items: T[]; totalPages: number }>
): Promise<T[]> {
  const acumulado: T[] = [];
  for (let page = 1; page <= MAX_PAGINAS; page += 1) {
    const { items, totalPages } = await pedirPagina(page);
    acumulado.push(...items);
    if (items.length === 0 || page >= totalPages) break;
  }
  return acumulado;
}
