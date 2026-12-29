import type { DetalleSet } from './misPartidos';

/** Una stat (o el rating): una línea de su color en cada carril. */
export interface Serie {
  id: string;
  nombre: string;
  color: string;
  /** Además del color, para distinguirla sin depender de él. */
  punteada?: boolean;
}

/** Un partido en la línea de tiempo, con lo que valió cada serie en ese carril. */
export interface PuntoTiempo {
  partidoId: string;
  momento: Date;
  valores: Record<string, number>;
  titulo: string;
  detalle: string;
  /** Vacío si se cargó sólo el total. */
  sets: DetalleSet[];
}

export interface Carril {
  id: string;
  nombre: string;
  nota?: string;
  /** Del más viejo al más nuevo. */
  puntos: PuntoTiempo[];
}

/**
 * Una columna por partido, en orden de fecha y compartida por todos los carriles: el mismo partido
 * cae en la misma vertical en el global y en su competencia. No es proporcional al tiempo porque
 * los torneos juntan muchos partidos en un día y quedarían encimados.
 */
export const columnasDe = (carriles: Carril[]) => {
  const porId = new Map<string, Date>();
  for (const c of carriles) for (const p of c.puntos) if (!porId.has(p.partidoId)) porId.set(p.partidoId, p.momento);
  return [...porId].map(([id, momento]) => ({ id, momento })).sort((a, b) => a.momento.getTime() - b.momento.getTime());
};

const ANCHO_MES = 42;
const mes = (d: Date) => d.toLocaleDateString('es-AR', { month: 'short' }).replace('.', '');

/** Un rótulo donde cambia el mes, con el año cuando cambia. Los que no entran sin pisarse se saltean. */
export const rotulosDeMes = (columnas: { id: string; momento: Date }[], ancho: number) => {
  const rotulos: { id: string; texto: string; x: number }[] = [];
  let anterior: Date | null = null;
  let anio: number | null = null;
  columnas.forEach(({ id, momento }, i) => {
    const cambia = anterior?.getMonth() !== momento.getMonth() || anterior?.getFullYear() !== momento.getFullYear();
    anterior = momento;
    const x = Math.max(0, Math.min(i * ancho, columnas.length * ancho - ANCHO_MES));
    if (!cambia || (rotulos.length && x - rotulos[rotulos.length - 1].x < ANCHO_MES)) return;
    rotulos.push({ id, x, texto: `${mes(momento)}${momento.getFullYear() !== anio ? ` ${String(momento.getFullYear()).slice(2)}` : ''}` });
    anio = momento.getFullYear();
  });
  return rotulos;
};

/**
 * Zoom semántico: cuanto más ancha es la columna de un partido, más se cuenta de él.
 * 0 sólo las líneas · 1 un punto por partido · 2 sus números · 3 set a set.
 */
export type Nivel = 0 | 1 | 2 | 3;
export const NIVEL_LABEL: Record<Nivel, string> = { 0: 'Líneas', 1: 'Partidos', 2: 'Números', 3: 'Set a set' };
/** Alto mínimo de un carril para que se lea lo que muestra cada nivel. */
export const ALTO_CARRIL: Record<Nivel, number> = { 0: 30, 1: 64, 2: 116, 3: 192 };

/** Desde qué ancho de columna se ve cada nivel. Sin sets cargados, el último no existe. */
export const anchosDeNivel = (maxSets: number): number[] => [0, 28, 132, ...(maxSets ? [Math.max(190, 100 + maxSets * 24)] : [])];

export const nivelDe = (ancho: number, anchos: number[]): Nivel => (anchos.filter((a) => ancho >= a).length - 1) as Nivel;

/** Sin zoom entra todo: si a los carriles no les da el alto, se muestra menos detalle en vez de scrollear. */
export const nivelAjustado = (ancho: number, anchos: number[], altoCarril: number): Nivel => {
  let nivel = nivelDe(ancho, anchos);
  while (nivel > 0 && altoCarril < ALTO_CARRIL[nivel]) nivel = (nivel - 1) as Nivel;
  return nivel;
};
