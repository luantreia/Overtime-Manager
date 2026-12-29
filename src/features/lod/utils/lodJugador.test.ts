import { eventosLod, proximosLod, recientesLod, type LodJugador, type PartidoLod } from './lodJugador';

const partido = (_id: string, fecha: string, estado: PartidoLod['estado']): PartidoLod => ({
  _id, fecha, estado, fechaConfirmada: true, modalidad: 'Foam', categoria: 'Libre', lugar: null, competencia: null,
  marcadorPropio: 3, marcadorRival: 1, delta: estado === 'finalizado' ? 12 : null, resultado: null,
});
const datos: LodJugador = {
  rankings: [],
  partidos: [
    partido('viejo', '2026-06-01T20:00:00Z', 'programado'),
    partido('jugado', '2026-06-02T20:00:00Z', 'finalizado'),
    partido('manana', '2026-06-11T20:00:00Z', 'programado'),
  ],
  // Medianoche UTC exacta: son las 21:00 de Argentina, no "sin hora".
  lobbies: [{ _id: 'lobby', titulo: 'Picado', fecha: '2026-06-11T00:00:00.000Z', estado: 'open', modalidad: 'Foam', categoria: 'Libre', lugar: null }],
};

it('próximos: junta lobbies y partidos, y deja afuera un programado que ya pasó', () => {
  const eventos = eventosLod(datos);
  expect(proximosLod(eventos, new Date('2026-06-10T15:00:00Z')).map((e) => e.id)).toEqual(['lobby', 'manana']);
  expect(recientesLod(eventos).map((e) => [e.id, e.marcador, e.delta])).toEqual([['jugado', '3-1', 12]]);
});

it('un lobby conserva su hora exacta', () => {
  const lobby = eventosLod(datos).find((e) => e.id === 'lobby');
  expect(lobby?.momento.toISOString()).toBe('2026-06-11T00:00:00.000Z');
  expect(lobby?.sinHora).toBe(false);
});
