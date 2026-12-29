import { unificarPartidos, type FilaResumenPartido } from './misPartidos';
import { cambioDe, compararPor, conNumeros, destacados, filtrar, fraseDe, rendimiento, resolverFiltros, tendenciaDe } from './rendimiento';

const fila = (n: number, hits: number, extra: Partial<FilaResumenPartido> = {}): FilaResumenPartido => ({
  _id: `p${n}`, fecha: `2026-03-${String(n).padStart(2, '0')}`, nombrePartido: `P${n}`, fuente: 'oficial',
  throws: 10, hits, outs: 2, catches: 1, modalidad: 'Foam', categoria: 'Masculino', ...extra,
});
const unir = (...filas: FilaResumenPartido[]) => unificarPartidos(filas, []);
const nada = { modalidad: '', categoria: '', anio: '', competencia: '', temporada: '' };

it('compara los últimos 5 contra los 5 anteriores', () => {
  const t = tendenciaDe(unir(...Array.from({ length: 12 }, (_, i) => fila(i + 1, i + 1 > 7 ? 6 : 3))));
  expect(t.ultimos.map((f) => f.id)).toEqual(['p12', 'p11', 'p10', 'p9', 'p8']);
  expect(t.anteriores.map((f) => f.id)).toEqual(['p7', 'p6', 'p5', 'p4', 'p3']);
  expect(t.metricas.hits).toEqual({ ahora: 6, antes: 3, cambio: 'mejor' });
  expect(fraseDe(t)).toBe('Venís mejorando en hits y efectividad.');
});

it('con menos de 6 partidos no inventa una tendencia', () => {
  const t = tendenciaDe(unir(fila(1, 1), fila(2, 9), fila(3, 9), fila(4, 9), fila(5, 9)));
  expect(t.anteriores).toEqual([]);
  expect(t.metricas.hits.cambio).toBeNull();
  expect(fraseDe(t)).toBe('Con 1 partido más vas a ver si estás mejorando.');
});

it('un partido sin día confirmado no entra en la tendencia', () => {
  const t = tendenciaDe(unir(fila(1, 1), fila(2, 5, { fechaConfirmada: false })));
  expect(t.ultimos.map((f) => f.id)).toEqual(['p1']);
});

it('en outs menos es mejor, y una diferencia chica es «igual»', () => {
  expect(cambioDe('outs', 1, 3)).toBe('mejor');
  expect(cambioDe('hits', 1, 3)).toBe('peor');
  expect(cambioDe('hits', 5.2, 5)).toBe('igual');
  expect(cambioDe('efectividad', null, 40)).toBeNull();
});

it('la efectividad pesa por throws y no divide por cero', () => {
  expect(rendimiento(conNumeros(unir(fila(1, 2, { throws: 2 }), fila(2, 0, { throws: 8 }))), 'efectividad')).toBe(20);
  expect(rendimiento(conNumeros(unir(fila(1, 0, { throws: 0 }))), 'efectividad')).toBeNull();
});

it('compara segmentos y sólo marca el mejor con partidos suficientes', () => {
  const cloth = { modalidad: 'Cloth' };
  const filas = unir(fila(1, 2), fila(2, 2), fila(3, 2), fila(4, 5, cloth), fila(5, 5, cloth));
  expect(compararPor(filas, 'modalidad').map((g) => [g.nombre, g.partidos, g.valores.hits, g.mejorEn])).toEqual([['Foam', 3, 2, []], ['Cloth', 2, 5, []]]);
  const conTres = [...filas, ...unir(fila(6, 5, cloth))];
  expect(compararPor(conTres, 'modalidad').find((g) => g.nombre === 'Cloth')?.mejorEn).toEqual(['hits', 'efectividad']);
});

it('un filtro que ya no existe cuenta como «todos», y se puede comparar sin su propio filtro', () => {
  const filas = unir(fila(1, 2), fila(2, 2, { modalidad: 'Cloth' }));
  expect(resolverFiltros(filas, { ...nada, anio: '2020' }).filtros.anio).toBe('');
  const foam = { ...nada, modalidad: 'Foam' };
  expect(filtrar(filas, foam)).toHaveLength(1);
  expect(filtrar(filas, foam, 'modalidad')).toHaveLength(2);
});

it('un partido con sólo tu planilla no se esconde por no tener modalidad', () => {
  const sinDato = { ...unir(fila(1, 2, { modalidad: null }))[0], totales: null };
  expect(filtrar([sinDato], { ...nada, modalidad: 'Foam' })).toHaveLength(1);
  expect(filtrar(unir(fila(1, 2, { modalidad: null })), { ...nada, modalidad: 'Foam' })).toHaveLength(0);
});

it('mejores y flojos no repiten partidos', () => {
  const seis = unir(...[1, 2, 3, 4, 5, 6].map((n) => fila(n, n)));
  const { mejores, flojos } = destacados(seis, 'hits');
  expect([mejores, flojos].map((l) => l.map((x) => x.valor))).toEqual([[6, 5, 4], [1, 2, 3]]);
  expect(destacados(seis.slice(0, 4), 'hits').flojos).toEqual([]);
});
