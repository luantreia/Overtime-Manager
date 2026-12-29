import { authFetch } from '../../../shared/utils/authFetch';
import type { LodJugador, Resultado } from '../utils/lodJugador';

export const getLodDeJugador = (jugadorId: string) => authFetch<LodJugador>(`/ranked/players/${jugadorId}/lod`);

/** Dónde se mira el ranking. Sin `temporada` es el histórico. */
export interface AmbitoRanking {
  competenciaId: string | null;
  modalidad: string | null;
  categoria: string | null;
  temporada: string;
}

export interface DetalleRanking {
  rating: { rating: number; matchesPlayed: number; wins: number; losses: number; draws?: number } | null;
  /** Del más nuevo al más viejo. */
  history: Array<{
    _id: string;
    partidoId: { _id: string; fecha: string } | null;
    preRating?: number;
    postRating?: number;
    delta?: number;
    outcome?: Resultado;
  }>;
}

const consulta = (a: AmbitoRanking) => {
  const q = new URLSearchParams();
  if (a.competenciaId) q.set('competition', a.competenciaId);
  if (a.temporada) q.set('season', a.temporada);
  if (a.modalidad) q.set('modalidad', a.modalidad);
  if (a.categoria) q.set('categoria', a.categoria);
  return q.toString();
};

/** Cuartos ('2027-Q1') con ranking en el global o en una competencia. */
export const getCuartos = async (competenciaId: string | null): Promise<string[]> => {
  const r = await authFetch<{ items: { _id: string }[] }>(`/ranked/periods${competenciaId ? `?competition=${competenciaId}` : ''}`);
  return (r?.items ?? []).map((t) => t._id);
};

export const getDetalleRanking = (jugadorId: string, a: AmbitoRanking) =>
  authFetch<DetalleRanking>(`/ranked/players/${jugadorId}/detail?${consulta(a)}`);

export const getPuesto = async (jugadorId: string, a: AmbitoRanking): Promise<number | null> =>
  (await authFetch<{ rank: number | null }>(`/ranked/players/${jugadorId}/rank-context?${consulta(a)}`))?.rank ?? null;
