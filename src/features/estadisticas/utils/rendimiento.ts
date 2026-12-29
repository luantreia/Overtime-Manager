import { fechaDePartido } from '../../../shared/utils/fechaPartido';
import { anioDe, type PartidoUnificado } from './misPartidos';
import type { Totales } from '../services/misNumerosService';

/** Las que dicen si jugaste mejor o peor. Los throws no: tirar más no es ni bueno ni malo. */
export type MetricaJuego = 'hits' | 'catches' | 'outs' | 'efectividad';
export const METRICAS_JUEGO: MetricaJuego[] = ['hits', 'catches', 'outs', 'efectividad'];
export const JUEGO_LABEL: Record<MetricaJuego, string> = { hits: 'Hits', catches: 'Catches', outs: 'Outs', efectividad: 'Efectividad' };

export type ConNumeros = PartidoUnificado & { totales: Totales };
export const conNumeros = (filas: PartidoUnificado[]) => filas.filter((f): f is ConNumeros => Boolean(f.totales));

/**
 * Promedio por partido o, en efectividad, hits sobre throws de todos juntos: promediar porcentajes
 * haría pesar igual un partido de 2 throws que uno de 30. `null` si no hay con qué calcularlo.
 */
export const rendimiento = (filas: ConNumeros[], metrica: MetricaJuego): number | null => {
  const sumar = (campo: keyof Totales) => filas.reduce((total, f) => total + f.totales[campo], 0);
  if (metrica !== 'efectividad') return filas.length ? sumar(metrica) / filas.length : null;
  const throws = sumar('throws');
  return throws ? (sumar('hits') / throws) * 100 : null;
};

export const mostrarValor = (metrica: MetricaJuego, valor: number | null): string =>
  valor === null ? '–' : metrica === 'efectividad' ? `${Math.round(valor)}%` : valor.toLocaleString('es-AR', { maximumFractionDigits: 1 });

export const VENTANA = 5;
/** Con menos partidos por lado, la diferencia la hace un solo partido. */
export const MINIMO = 3;

export type Cambio = 'mejor' | 'peor' | 'igual';

/** En outs, menos es mejor. Las diferencias chicas cuentan como «igual». */
export const cambioDe = (metrica: MetricaJuego, ahora: number | null, antes: number | null): Cambio | null => {
  if (ahora === null || antes === null) return null;
  const diferencia = ahora - antes;
  const minima = metrica === 'efectividad' ? 3 : Math.max(0.3, antes * 0.1);
  if (Math.abs(diferencia) < minima) return 'igual';
  const favorable = metrica === 'outs' ? diferencia < 0 : diferencia > 0;
  return favorable ? 'mejor' : 'peor';
};

export interface Tendencia {
  /** Del más nuevo al más viejo. Sin comparación posible, todos los que haya. */
  ultimos: ConNumeros[];
  /** Los mismos cuántos, justo antes. Vacío si todavía no alcanzan para comparar. */
  anteriores: ConNumeros[];
  metricas: Record<MetricaJuego, { ahora: number | null; antes: number | null; cambio: Cambio | null }>;
}

/** Los últimos partidos contra los anteriores. Sólo con día confirmado: si no, no se sabe el orden. */
export const tendenciaDe = (filas: PartidoUnificado[]): Tendencia => {
  const enOrden = conNumeros(filas)
    .filter((f) => f.fechaConfirmada && fechaDePartido(f.fecha))
    .sort((a, b) => fechaDePartido(b.fecha)!.getTime() - fechaDePartido(a.fecha)!.getTime());
  const cuantos = Math.min(VENTANA, Math.floor(enOrden.length / 2));
  const alcanza = cuantos >= MINIMO;
  const ultimos = alcanza ? enOrden.slice(0, cuantos) : enOrden;
  const anteriores = alcanza ? enOrden.slice(cuantos, cuantos * 2) : [];
  const metricas = Object.fromEntries(METRICAS_JUEGO.map((m) => {
    const ahora = rendimiento(ultimos, m);
    const antes = rendimiento(anteriores, m);
    return [m, { ahora, antes, cambio: cambioDe(m, ahora, antes) }];
  })) as Tendencia['metricas'];
  return { ultimos, anteriores, metricas };
};

const enumerar = (metricas: MetricaJuego[]) =>
  metricas.map((m) => JUEGO_LABEL[m].toLowerCase()).join(', ').replace(/, ([^,]*)$/, ' y $1');

export const fraseDe = ({ ultimos, anteriores, metricas }: Tendencia): string => {
  if (!ultimos.length) return 'Todavía no hay partidos con fecha y números para ver cómo venís.';
  if (!anteriores.length) {
    const faltan = MINIMO * 2 - ultimos.length;
    return `Con ${faltan} ${faltan === 1 ? 'partido' : 'partidos'} más vas a ver si estás mejorando.`;
  }
  const con = (cambio: Cambio) => METRICAS_JUEGO.filter((m) => metricas[m].cambio === cambio);
  const mejor = enumerar(con('mejor'));
  const peor = enumerar(con('peor'));
  if (mejor && peor) return `Mejoraste en ${mejor}, pero bajaste en ${peor}.`;
  if (mejor) return `Venís mejorando en ${mejor}.`;
  if (peor) return `Bajaste en ${peor}.`;
  return 'Venís parejo, sin cambios importantes.';
};

export type Dimension = 'modalidad' | 'categoria' | 'anio' | 'competencia' | 'temporada';
export const DIMENSIONES: Dimension[] = ['modalidad', 'categoria', 'anio', 'competencia', 'temporada'];
export const DIMENSION_LABEL: Record<Dimension, string> = {
  modalidad: 'Modalidad', categoria: 'Categoría', anio: 'Año', competencia: 'Competencia', temporada: 'Temporada',
};

/** Vacío si el partido no tiene ese dato. La temporada lleva su competencia: «Apertura» hay en varias. */
export const valorEn = (f: PartidoUnificado, dimension: Dimension): string => {
  if (dimension === 'anio') return anioDe(f);
  if (dimension === 'temporada') return f.temporada ? [f.competencia, f.temporada].filter(Boolean).join(' · ') : '';
  return f[dimension] ?? '';
};

export type Filtros = Record<Dimension, string>;

/** Los partidos con sólo tu planilla no traen modalidad ni categoría: si falta el dato, no se esconden. */
export const filtrar = (filas: PartidoUnificado[], filtros: Filtros, sin?: Dimension): PartidoUnificado[] =>
  filas.filter((f) => DIMENSIONES.every((d) => d === sin || !filtros[d] || valorEn(f, d) === filtros[d] || (!f.totales && !valorEn(f, d))));

/** Opciones que quedan con los filtros anteriores. Uno que ya no existe cuenta como «todos». */
export const resolverFiltros = (filas: PartidoUnificado[], pedidos: Filtros) => {
  const filtros = { ...pedidos };
  const opciones = {} as Record<Dimension, string[]>;
  let quedan = filas;
  for (const d of DIMENSIONES) {
    opciones[d] = [...new Set(quedan.map((f) => valorEn(f, d)).filter(Boolean))].sort();
    if (d === 'anio') opciones[d].reverse();
    if (!opciones[d].includes(filtros[d])) filtros[d] = '';
    const elegido = filtros[d];
    if (elegido) quedan = quedan.filter((f) => valorEn(f, d) === elegido);
  }
  return { filtros, opciones };
};

export interface Grupo {
  nombre: string;
  partidos: number;
  valores: Record<MetricaJuego, number | null>;
  /** En qué métricas es el mejor de los grupos con partidos suficientes. */
  mejorEn: MetricaJuego[];
}

export const compararPor = (filas: PartidoUnificado[], dimension: Dimension): Grupo[] => {
  const porNombre = new Map<string, ConNumeros[]>();
  for (const f of conNumeros(filas)) {
    const nombre = valorEn(f, dimension);
    if (nombre) porNombre.set(nombre, [...(porNombre.get(nombre) ?? []), f]);
  }
  const grupos: Grupo[] = [...porNombre].map(([nombre, lista]) => ({
    nombre,
    partidos: lista.length,
    valores: Object.fromEntries(METRICAS_JUEGO.map((m) => [m, rendimiento(lista, m)])) as Grupo['valores'],
    mejorEn: [],
  }));
  for (const m of METRICAS_JUEGO) {
    const aptos = grupos.filter((g) => g.partidos >= MINIMO && g.valores[m] !== null);
    if (aptos.length < 2) continue;
    const valores = aptos.map((g) => g.valores[m]!);
    const mejor = m === 'outs' ? Math.min(...valores) : Math.max(...valores);
    // Si todos valen lo mismo no hay un mejor.
    if (valores.some((v) => v !== mejor)) aptos.filter((g) => g.valores[m] === mejor).forEach((g) => g.mejorEn.push(m));
  }
  return grupos.sort((a, b) => (dimension === 'anio' ? b.nombre.localeCompare(a.nombre) : b.partidos - a.partidos));
};

const DESTACADOS = 3;

/** Los mejores y los más flojos en una métrica. Con pocos partidos van todos juntos, sin repetir. */
export const destacados = (filas: PartidoUnificado[], metrica: MetricaJuego) => {
  const conValor = conNumeros(filas).flatMap((fila) => {
    const valor = rendimiento([fila], metrica);
    return valor === null ? [] : [{ fila, valor }];
  });
  // `sort` es estable: a igual valor queda primero el más nuevo.
  const orden = conValor.sort((a, b) => (metrica === 'outs' ? a.valor - b.valor : b.valor - a.valor));
  if (orden.length < DESTACADOS * 2) return { mejores: orden, flojos: [] };
  return { mejores: orden.slice(0, DESTACADOS), flojos: orden.slice(-DESTACADOS).reverse() };
};
