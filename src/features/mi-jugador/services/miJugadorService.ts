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

export type ReclamoPendiente = {
  jugadorId: string;
  nombre: string;
  faltaConfirmarEmail: boolean;
  disputa?: boolean;
};

/** La ficha de la cuenta, o el pedido que está esperando respuesta. */
export const getMiReclamo = () =>
  authFetch<{ ficha: { _id: string; nombre: string } | null; pendiente: ReclamoPendiente | null }>('/jugadores/me/reclamo');

export const reenviarVerificacion = () =>
  authFetch<{ message: string }>('/auth/verificar-email/reenviar', { method: 'POST' });

/**
 * Fichas parecidas al nombre que se está por crear. Si el nombre completo no aparece se prueba con la
 * primera y la última palabra: "Juan Pablo Gómez" puede estar cargado como "Juan Gomez".
 */
export const buscarParecidos = async (nombre: string, signal?: AbortSignal): Promise<JugadorBusqueda[]> => {
  const lista = await buscarJugadores(nombre, signal);
  const palabras = nombre.trim().split(/\s+/);
  if (lista.length > 0 || palabras.length < 3) return lista;
  return buscarJugadores(`${palabras[0]} ${palabras[palabras.length - 1]}`, signal);
};

/**
 * Reclama un jugador existente. Una ficha libre queda vinculada en el momento (`vinculado`) si el email
 * está confirmado; si no, espera a que lo confirme. Si la ficha ya tiene dueño hace falta `motivo`: responde primero
 * el dueño y, si no contesta en 7 días o no está de acuerdo, decide un admin de Overtime.
 */
export const reclamarJugador = (jugadorId: string, motivo?: string) =>
  authFetch<{ message: string; vinculado?: boolean; faltaConfirmarEmail?: boolean; disputa?: boolean }>(`/jugadores/${jugadorId}/claim`, {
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
    // El servidor dice por qué ficha es: puede no ser ésta.
    return { tipo: 'pendiente', mensaje };
  }
  return { tipo: 'otro', mensaje: mensaje || 'No pudimos completar la acción. Probá de nuevo.' };
};
