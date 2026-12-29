import { columnasDe } from '../../estadisticas/utils/lineaTiempo';
import { carrilesDeRating, cuartoDe, tramoDelHistorico, type LineaRanking } from './lineasRating';

const h = (id: string, fecha: string, postRating: number, delta: number) => ({
  _id: id, partidoId: { _id: id, fecha }, preRating: postRating - delta, postRating, delta, outcome: delta > 0 ? 'win' as const : 'loss' as const,
});
const global = { rating: null, history: [h('c', '2026-11-10T20:00:00Z', 1520, 10), h('b', '2026-10-05T20:00:00Z', 1510, -5), h('a', '2026-08-01T20:00:00Z', 1515, 15)] };

it('el cuarto se cuenta en hora argentina', () => {
  expect(cuartoDe('2027-01-01T02:00:00Z')).toBe('2026-Q4');
  expect(cuartoDe('2027-01-01T03:00:00Z')).toBe('2027-Q1');
});

it('un cuarto sin tabla propia sale del histórico', () => {
  const t = tramoDelHistorico(global, '2026-Q4');
  expect(t.history.map((x) => x._id)).toEqual(['c', 'b']);
  expect(t.rating).toEqual({ rating: 1520, matchesPlayed: 2, wins: 1, losses: 1, draws: 0 });
  expect(tramoDelHistorico(global, '2025-Q1').rating).toBeNull();
});

it('el mismo partido comparte columna en el global y en su competencia', () => {
  const lineas: LineaRanking[] = [
    { id: '', nombre: 'Global', ...global, esTramo: false },
    { id: 'l', nombre: 'Liga', rating: null, history: [h('b', '2026-10-05T20:00:00Z', 1490, -10)], esTramo: false },
    { id: 'x', nombre: 'Vacía', rating: null, history: [], esTramo: false },
  ];
  const carriles = carrilesDeRating(lineas);
  expect(carriles.map((c) => [c.nombre, c.puntos.map((p) => p.partidoId)])).toEqual([['Global', ['a', 'b', 'c']], ['Liga', ['b']]]);
  expect(columnasDe(carriles).map((c) => c.id)).toEqual(['a', 'b', 'c']);
});
