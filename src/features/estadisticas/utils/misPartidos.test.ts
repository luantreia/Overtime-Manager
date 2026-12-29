import type { FilaMisNumeros } from '../services/misNumerosService';
import {
  fechaVisible,
  filtrarPorFuente,
  sumarTotales,
  ultimoQueSuma,
  unificarPartidos,
  type FilaResumenPartido,
  type FuenteFiltro,
} from './misPartidos';

const partido = (id: string, fecha: string, extra: Partial<FilaMisNumeros['partido']> = {}) => ({
  _id: id,
  fecha,
  estado: 'finalizado',
  nombre: `Partido ${id}`,
  competencia: { _id: 'c1', nombre: 'Liga' },
  ...extra,
});

const resumen: FilaResumenPartido[] = [
  { _id: 'p1', fecha: '2026-03-12', nombrePartido: 'Osos vs Lobos', fuente: 'oficial', throws: 9, hits: 4, outs: 1, catches: 2 },
  { _id: 'p2', fecha: '2026-03-05', nombrePartido: 'Osos vs Azules', fuente: 'planilla', throws: 7, hits: 2, outs: 0, catches: 1 },
];

const misNumeros: FilaMisNumeros[] = [
  {
    // Mismo partido que p1: oficial + planilla propia. Una sola fila en la lista.
    partido: partido('p1', '2026-03-12') as FilaMisNumeros['partido'],
    oficial: { throws: 9, hits: 4, outs: 1, catches: 2 },
    equipo: null,
    propia: { planillaId: 'pl1', totales: { throws: 5, hits: 3, outs: 0, catches: 1 }, aporte: null, notas: '', actualizada: '2026-03-13' },
  },
  {
    // Sólo planilla propia: no suma a los totales.
    partido: partido('p3', '2026-03-20') as FilaMisNumeros['partido'],
    oficial: null,
    equipo: null,
    propia: { planillaId: 'pl3', totales: { throws: 3, hits: 1, outs: 0, catches: 0 }, aporte: null, notas: '', actualizada: '2026-03-21' },
  },
];

describe('unificarPartidos', () => {
  it('muestra cada partido una sola vez, aunque tenga oficial y planilla propia', () => {
    const filas = unificarPartidos(resumen, misNumeros);
    expect(filas.map((f) => f.id)).toEqual(['p3', 'p1', 'p2']);
    const p1 = filas.find((f) => f.id === 'p1');
    expect(p1?.fuente).toBe('oficial');
    expect(p1?.totales?.hits).toBe(4);
    expect(p1?.propia?.totales.hits).toBe(3);
  });

  it('un partido sólo con planilla propia no tiene fuente ni totales', () => {
    const p3 = unificarPartidos(resumen, misNumeros).find((f) => f.id === 'p3');
    expect(p3?.fuente).toBeNull();
    expect(p3?.totales).toBeNull();
    expect(p3?.competencia).toBe('Liga');
  });
});

describe('filtrarPorFuente y sumarTotales', () => {
  const filas = unificarPartidos(resumen, misNumeros);

  it('"oficial" sólo deja las filas oficiales y recalcula los totales', () => {
    const visibles = filtrarPorFuente(filas, 'oficial');
    expect(visibles.map((f) => f.id)).toEqual(['p1']);
    expect(sumarTotales(visibles)).toEqual({ partidos: 1, throws: 9, hits: 4, outs: 1, catches: 2 });
  });

  it('"planilla" deja sólo las planillas del equipo', () => {
    expect(filtrarPorFuente(filas, 'planilla').map((f) => f.id)).toEqual(['p2']);
  });

  it('"todas" suma las que tienen fuente y no cuenta las que sólo tienen planilla propia', () => {
    expect(sumarTotales(filtrarPorFuente(filas, 'todas'))).toEqual({
      partidos: 2,
      throws: 16,
      hits: 6,
      outs: 1,
      catches: 3,
    });
  });

  it('un partido con planilla en cero queda «sin números» y los conteos cierran', () => {
    const conVacio = unificarPartidos(resumen, [
      ...misNumeros,
      { partido: partido('p4', '2026-02-01') as FilaMisNumeros['partido'], oficial: null, equipo: null, propia: null },
    ]);
    const cuantos = (f: FuenteFiltro) => filtrarPorFuente(conVacio, f).length;
    expect(filtrarPorFuente(conVacio, 'sin_numeros').map((f) => f.id)).toEqual(['p4']);
    expect(filtrarPorFuente(conVacio, 'propia').map((f) => f.id)).toEqual(['p3']);
    expect(cuantos('oficial') + cuantos('planilla') + cuantos('propia') + cuantos('sin_numeros')).toBe(cuantos('todas'));
  });

  it('ni la fecha de relleno ni una futura ganan como último partido', () => {
    const [p1, p2] = resumen;
    const relleno = { ...p1, _id: 'r', fecha: '2026-12-31', fechaConfirmada: false };
    const futuro = { ...p1, _id: 'f', fecha: '2026-12-30' };
    const todas = unificarPartidos([relleno, futuro, p1, p2], []);
    expect(todas.map((f) => f.id)).toEqual(['f', 'p1', 'p2', 'r']);
    expect(ultimoQueSuma(todas, new Date('2026-06-01'))?.id).toBe('p1');
    expect(ultimoQueSuma(unificarPartidos([relleno], []))?.id).toBe('r');
    expect(fechaVisible(relleno.fecha, false)).toBe('Fecha a confirmar');
  });

  it('el hero es el último partido que suma, no uno sólo propio', () => {
    expect(ultimoQueSuma(filas)?.id).toBe('p1');
  });
});
