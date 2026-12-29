import { fechaDePartido } from '../../../shared/utils/fechaPartido';
import type { Carril } from '../../estadisticas/utils/lineaTiempo';
import type { DetalleSet } from '../../estadisticas/utils/misPartidos';
import type { DetalleRanking } from '../services/lodJugadorService';
import { conSigno, RESULTADO_LABEL } from './lodJugador';

/** Un ranking del jugador (el global o el de una competencia) en la temporada elegida. */
export interface LineaRanking {
  /** Id de la competencia; '' es el global. */
  id: string;
  nombre: string;
  rating: DetalleRanking['rating'];
  history: DetalleRanking['history'];
  /** Ese cuarto no tuvo ranking propio: es la parte del histórico que cae en esas fechas. */
  esTramo: boolean;
}

/** Los rankings por cuarto empiezan acá (overtime/src/utils/periodoRanked.js). */
const PRIMER_CUARTO = '2027-Q1';

export const nombreCuarto = (cuarto: string) => `${cuarto.slice(5)} ${cuarto.slice(0, 4)}`;
export const sinTablaPropia = (cuarto: string) => cuarto !== '' && cuarto < PRIMER_CUARTO;

/** Cuarto del año en hora argentina (UTC-3), igual que el backend. */
export const cuartoDe = (fecha: string) => {
  const d = new Date(new Date(fecha).getTime() - 3 * 3600_000);
  return `${d.getUTCFullYear()}-Q${Math.floor(d.getUTCMonth() / 3) + 1}`;
};

/** Lo que pasó en un cuarto según el histórico: con qué rating se terminó y cómo fueron los partidos. */
export const tramoDelHistorico = (historico: DetalleRanking, cuarto: string): Pick<LineaRanking, 'rating' | 'history'> => {
  const history = historico.history.filter((h) => h.partidoId && typeof h.delta === 'number' && cuartoDe(h.partidoId.fecha) === cuarto);
  const cuantos = (o: string) => history.filter((h) => h.outcome === o).length;
  return {
    history,
    rating: history.length
      ? { rating: history[0].postRating ?? 0, matchesPlayed: history.length, wins: cuantos('win'), losses: cuantos('loss'), draws: cuantos('draw') }
      : null,
  };
};

/** `setsDe`: los números set a set de los partidos que los tienen cargados. */
export const carrilesDeRating = (lineas: LineaRanking[], setsDe: Map<string, DetalleSet[]> = new Map()): Carril[] =>
  lineas.flatMap((l) => {
    // Llega del más nuevo al más viejo; al revés, el orden de carga desempata los del mismo día.
    const puntos = [...l.history].reverse().flatMap((h) => {
      const momento = fechaDePartido(h.partidoId?.fecha);
      if (!h.partidoId || !momento || typeof h.postRating !== 'number' || typeof h.delta !== 'number') return [];
      return [{
        partidoId: h.partidoId._id,
        momento,
        valores: { rating: Math.round(h.postRating) },
        titulo: h.outcome ? RESULTADO_LABEL[h.outcome] : 'Jugaste',
        detalle: `${Math.round(h.postRating)} (${conSigno(h.delta)})`,
        sets: setsDe.get(h.partidoId._id) ?? [],
      }];
    }).sort((a, b) => a.momento.getTime() - b.momento.getTime());
    if (!puntos.length) return [];
    return [{ id: l.id, nombre: l.nombre, nota: l.esTramo ? 'según el histórico' : undefined, puntos }];
  });
