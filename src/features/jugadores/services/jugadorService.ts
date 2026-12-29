import { authFetch } from '../../../shared/utils/authFetch';
import { idDePersona } from '../../../shared/features/solicitudes/aprobacionFichaje';
import type { Jugador } from '../../../types';

// Normalizador ligero: respeta los datos que provienen del modelo backend.
// No fabricamos campos ni valores por defecto; simplemente garantizamos `id` y dejamos
// el resto tal cual viene (o undefined si no está presente).
const mapBackendJugador = (b: any): Jugador => {
  const id = b?._id ?? b?.id ?? '';

  return {
    id,
    nombre: b?.nombre ?? b?.alias ?? '',
    alias: b?.alias,
    genero: b?.genero,
    foto: b?.foto,
    nacionalidad: b?.nacionalidad,
    creadoPor: b?.creadoPor,
    administradores: Array.isArray(b?.administradores) ? b.administradores.map(idDePersona).filter(Boolean) : undefined,
    perfilReclamado: b?.perfilReclamado,
    // legacy/optional fields
    posicion: b?.posicion,
    estado: b?.estado,
    numeroCamiseta: b?.numeroCamiseta,
    rolEnEquipo: b?.rol ?? b?.rolEnEquipo,
    rol: b?.rol ?? undefined,
    // Prefer explicit `fechaInicio`/`fechaFin` when present; fallback to legacy `desde`/`hasta`.
    fechaInicio: b?.fechaInicio ?? b?.desde ?? undefined,
    fechaFin: b?.fechaFin ?? b?.hasta ?? null,
    contratoId: b?._id ?? undefined,
    edad: b?.edad,
  } as Jugador;
};

export const getJugadorById = async (id: string): Promise<Jugador> => {
  const backend = await authFetch<any>(`/jugadores/${id}`);
  return mapBackendJugador(backend);
};

export const getCurrentJugador = async (): Promise<Jugador> => {
  const backend = await authFetch<any>(`/jugadores/me/profile`);
  return mapBackendJugador(backend);
};

export const getJugadores = async (): Promise<Jugador[]> => {
  // Sólo los jugadores que esta cuenta administra. Sin fallback a `/jugadores` (todos):
  // eso mostraba fichas de otras personas si este endpoint fallaba.
  const backend = await authFetch<any[]>(`/jugadores/admin`);
  return (backend || []).map(mapBackendJugador);
};

export const updateJugador = async (id: string, payload: Partial<Jugador>): Promise<Jugador> => {
  const backend = await authFetch<any>(`/jugadores/${id}`, { method: 'PATCH', body: payload });
  return mapBackendJugador(backend);
};

export const generarInvitacion = async (id: string): Promise<{ token: string; expiresAt: string }> => {
  return authFetch<{ token: string; expiresAt: string }>(`/jugadores/${id}/invitaciones`, { method: 'POST' });
};
