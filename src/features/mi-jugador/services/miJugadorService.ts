import { authFetch } from '../../../shared/utils/authFetch';
import { getEquiposDelJugador } from '../../jugadores/services/jugadorEquipoService';

export type JugadorBusqueda = {
  id: string;
  nombre: string;
  alias?: string;
  perfilReclamado: boolean;
};

type JugadorBackend = {
  _id: string;
  nombre: string;
  alias?: string;
  perfilReclamado?: boolean;
};

export type ErrorMiJugador = {
  tipo: 'ya-reclamado' | 'ya-tiene-propio' | 'pendiente' | 'red' | 'otro';
  mensaje: string;
};

/** Único lugar que conoce las rutas del backend para "mi jugador". */

/** Búsqueda pública por nombre, alias o DNI. Respuesta paginada: `{ items, total, ... }`. */
export const buscarJugadores = async (texto: string, signal?: AbortSignal): Promise<JugadorBusqueda[]> => {
  const params = new URLSearchParams({ search: texto.trim(), limit: '10' });
  const respuesta = await authFetch<{ items?: JugadorBackend[] }>(`/jugadores?${params.toString()}`, { signal });
  return (respuesta.items ?? []).map((j) => ({
    id: String(j._id),
    nombre: j.nombre,
    alias: j.alias,
    perfilReclamado: Boolean(j.perfilReclamado),
  }));
};

/** Equipos actuales del jugador, o `null` si no se pudieron cargar (no es lo mismo que "sin equipo"). */
export const equiposDeJugador = (jugadorId: string): Promise<string[] | null> =>
  getEquiposDelJugador(jugadorId)
    .then((equipos) => equipos.map((e) => e.nombre))
    .catch(() => null);

/**
 * Pide reclamar un jugador existente. Si la ficha ya tiene dueño hace falta `motivo`: responde primero
 * el dueño y, si no contesta en 7 días o no está de acuerdo, decide un admin de Overtime.
 */
export const reclamarJugador = (jugadorId: string, motivo?: string) =>
  authFetch<{ message: string; solicitudId: string; disputa?: boolean }>(`/jugadores/${jugadorId}/claim`, {
    method: 'POST',
    body: motivo ? { motivo } : {},
  });

/** Pide administrar la ficha de otra persona (un hijo, por ejemplo). No cambia de quién es la ficha. */
export const pedirAdministrarJugador = (jugadorId: string, motivo: string) =>
  authFetch<{ _id: string }>('/solicitudes-edicion', {
    method: 'POST',
    body: { tipo: 'usuario-solicitar-admin-jugador', entidad: jugadorId, datosPropuestos: { jugadorId, motivo } },
  });

/** Crea el jugador propio. Va directo (no por solicitud) porque el backend lo vincula al instante. */
export const crearMiJugador = (datos: { nombre: string; alias?: string }) =>
  authFetch<{ _id: string; nombre: string }>('/jugadores', { method: 'POST', body: datos });

/** Convierte un error de la API en un mensaje que la pantalla puede mostrar. */
export const traducirErrorMiJugador = (err: unknown): ErrorMiJugador => {
  const status = (err as { status?: number } | null)?.status;
  const mensaje = (err as Error | null)?.message ?? '';

  if (status === undefined || status >= 500) {
    return { tipo: 'red', mensaje: 'No pudimos conectar con el servidor. Revisá tu conexión e intentá de nuevo.' };
  }
  if (/reclamado por otro|ya ha sido reclamado/i.test(mensaje)) {
    return {
      tipo: 'ya-reclamado',
      mensaje: 'Este jugador ya tiene dueño. Si es tuyo, contanos por qué y se lo preguntamos.',
    };
  }
  if (/más de un perfil|perfil vinculado/i.test(mensaje)) {
    return {
      tipo: 'ya-tiene-propio',
      mensaje: `${mensaje}. Si este también sos vos, más adelante vas a poder pedir que se unan.`,
    };
  }
  if (/solicitud de reclamo pendiente/i.test(mensaje)) {
    return { tipo: 'pendiente', mensaje: 'Ya tenés una solicitud pendiente para este jugador.' };
  }
  return { tipo: 'otro', mensaje: mensaje || 'No pudimos completar la acción. Probá de nuevo.' };
};
