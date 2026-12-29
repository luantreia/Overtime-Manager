import { agruparPorTorneo, carrilesPorCompetencia, filtrarPorContexto, unificarPartidos, valorDe, type FilaResumenPartido } from './misPartidos';
import { columnasDe } from './lineaTiempo';

const fila = (_id: string, fecha: string, extra: Partial<FilaResumenPartido> = {}): FilaResumenPartido => ({
  _id, fecha, nombrePartido: _id, fuente: 'oficial', throws: 10, hits: 4, outs: 0, catches: 0, ...extra,
});
const moran = { _id: 'm', nombre: 'MORAN' };
const lynch = { _id: 'l', nombre: 'LYNCH' };
const filas = unificarPartidos(
  [
    fila('a', '2026-05-10', { equipo: moran, competencia: { _id: 'c', nombre: 'Liga' }, temporada: { _id: 't', nombre: 'Apertura' } }),
    fila('b', '2026-05-03', { equipo: lynch }),
    fila('picado', '2026-04-20', { equipo: { _id: 'x', nombre: 'Ranked Rojo' }, lod: true }),
    fila('rankeado', '2026-04-10', { equipo: moran, lod: true }),
  ],
  [{
    partido: { _id: 'propio', fecha: '2026-03-01', estado: 'finalizado', equipoLocal: { _id: 'l' }, equipoVisitante: { _id: 'z' } },
    oficial: null, equipo: null, propia: null,
  }],
);
const ids = (c: Parameters<typeof filtrarPorContexto>[1]) => filtrarPorContexto(filas, c).map((f) => f.id);

it('cada equipo ve lo suyo, también un partido sin fila del resumen', () => {
  expect(ids({ tipo: 'equipo', id: 'm' })).toEqual(['a', 'rankeado']);
  expect(ids({ tipo: 'equipo', id: 'l' })).toEqual(['b', 'propio']);
});

it('LoD va aparte de «todos», salvo lo rankeado que jugaste con tu equipo', () => {
  expect(ids({ tipo: 'lod' })).toEqual(['picado', 'rankeado']);
  expect(ids({ tipo: 'todos', ids: ['m', 'l'] })).toEqual(['a', 'b', 'rankeado', 'propio']);
});

it('línea de tiempo: un carril por competencia, de viejo a nuevo y sin fechas de relleno', () => {
  const { carriles, sinFecha } = carrilesPorCompetencia([...filas, ...unificarPartidos([fila('r', '2026-12-31', { fechaConfirmada: false })], [])], 'hits');
  expect(sinFecha).toBe(1);
  expect(carriles.map((c) => [c.nombre, c.puntos.map((p) => p.partidoId)])).toEqual([
    ['Liga', ['a']], ['Sin competencia', ['rankeado', 'picado', 'b']],
  ]);
  expect(columnasDe(carriles).map((c) => [c.id, c.cambiaMes])).toEqual([['rankeado', true], ['picado', false], ['b', true], ['a', false]]);
});

it('efectividad sin throws no divide por cero', () => {
  expect(valorDe({ throws: 0, hits: 0, outs: 0, catches: 1 }, 'efectividad')).toBe(0);
  expect(valorDe({ throws: 10, hits: 4, outs: 0, catches: 0 }, 'efectividad')).toBe(40);
});

it('agrupa por competencia y temporada', () => {
  expect(agruparPorTorneo(filas).map((g) => [g.titulo, g.partidos.length])).toEqual([['Liga · Apertura', 1], ['Sin competencia', 4]]);
});
