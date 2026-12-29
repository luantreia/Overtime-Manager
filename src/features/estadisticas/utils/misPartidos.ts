import type { FilaMisNumeros, PartidoRef, Totales, Aporte } from '../services/misNumerosService';
import type { Carril } from './lineaTiempo';
import { diaPartido, fechaDePartido, formatFechaPartido } from '../../../shared/utils/fechaPartido';

/**
 * Una sola superficie: cada partido aparece una vez. Une dos fuentes de datos por id de partido:
 * - el resumen del jugador (una fila por partido con la fuente ya resuelta: oficial o planilla del equipo);
 * - "Mis números" (el partido completo, con competencia, oficial, planilla propia y aporte).
 */

export type FuenteResuelta = 'oficial' | 'planilla';
/** De dónde salen los números: `propia` y `sin_numeros` no suman a los totales. */
export type Origen = FuenteResuelta | 'propia' | 'sin_numeros';
export type FuenteFiltro = 'todas' | Origen;

/** Fila de `estadisticasPorPartido` del backend (filasJugadorService.js). */
export interface Ref {
  _id: string;
  nombre: string;
}
export type DetalleSet = Totales & { numero: number };

export interface FilaResumenPartido {
  _id: string;
  fecha: string | null;
  fechaConfirmada?: boolean;
  nombrePartido: string | null;
  fuente: FuenteResuelta;
  throws: number;
  hits: number;
  outs: number;
  catches: number;
  /** Con qué equipo jugó. */
  equipo?: Ref | null;
  /** Partido con ranking LoD. */
  lod?: boolean;
  competencia?: Ref | null;
  temporada?: Ref | null;
  fase?: Ref | null;
  sets?: DetalleSet[];
}

export interface PartidoUnificado {
  id: string;
  fecha: string | null;
  fechaConfirmada: boolean;
  nombre: string;
  competencia: string | null;
  /** Fuente que suma a los totales. `null`: sólo hay planilla propia, o todavía no hay números. */
  fuente: FuenteResuelta | null;
  /** Totales de la fuente resuelta. `null` si no suma. */
  totales: Totales | null;
  /** Referencia del partido (puede faltar si sólo vino del resumen). */
  partido: PartidoRef | null;
  /** Lo que cargó el propio jugador, si lo cargó. */
  propia: FilaMisNumeros['propia'];
  /** Para avisar cuando la planilla propia no coincide con lo que suma. */
  oficial: Totales | null;
  equipo: Totales | null;
  /** Con qué equipo jugó; vacío si sólo se saben los dos que jugaron el partido. */
  equiposPosibles: string[];
  lod: boolean;
  temporada: string | null;
  fase: string | null;
  /** Vacío si se cargó sólo el total del partido. */
  sets: DetalleSet[];
}

export interface TotalesFiltrados extends Totales {
  partidos: number;
}

const SIN_TOTALES: Totales = { throws: 0, hits: 0, outs: 0, catches: 0 };

/** El día del partido, sin mostrar la fecha de relleno como si fuera real. */
export const fechaVisible = (fecha: string | null | undefined, confirmada = true): string => {
  if (!fecha) return 'Sin fecha';
  return confirmada ? formatFechaPartido(diaPartido(fecha)) : 'Fecha a confirmar';
};

/** Nombre del partido. Nunca "Local vs Visitante" inventado: si falta, competencia y fecha. */
export const nombreDePartido = (p: PartidoRef | null | undefined): string => {
  if (!p) return 'Partido sin nombre';
  if (p.nombre) return p.nombre;
  const contexto = [p.competencia?.nombre, fechaVisible(p.fecha, p.fechaConfirmada)].filter(Boolean).join(' · ');
  return contexto || 'Partido sin nombre';
};

/** Del más nuevo al más viejo; los que no tienen día confirmado, al final. */
const porFechaDesc = (a: PartidoUnificado, b: PartidoUnificado) =>
  Number(b.fechaConfirmada) - Number(a.fechaConfirmada) ||
  (fechaDePartido(b.fecha)?.getTime() ?? 0) - (fechaDePartido(a.fecha)?.getTime() ?? 0);

/** Sin fila del resumen no se sabe con cuál jugó: el de la planilla o, si no, los dos del partido. */
const equiposDe = (mis: FilaMisNumeros | undefined): string[] =>
  (mis?.equipo?.equipo ? [mis.equipo.equipo] : [mis?.partido.equipoLocal, mis?.partido.equipoVisitante])
    .flatMap((e) => (e?._id ? [e._id] : []));

export const unificarPartidos = (
  resumen: FilaResumenPartido[],
  misNumeros: FilaMisNumeros[],
): PartidoUnificado[] => {
  const misPorId = new Map(misNumeros.map((f) => [f.partido._id, f]));
  const porId = new Map<string, PartidoUnificado>();

  for (const f of resumen) {
    const mis = misPorId.get(f._id);
    porId.set(f._id, {
      id: f._id,
      fecha: f.fecha ?? mis?.partido.fecha ?? null,
      fechaConfirmada: f.fechaConfirmada ?? true,
      nombre: f.nombrePartido || nombreDePartido(mis?.partido),
      competencia: f.competencia?.nombre ?? mis?.partido.competencia?.nombre ?? null,
      fuente: f.fuente,
      totales: { throws: f.throws, hits: f.hits, outs: f.outs, catches: f.catches },
      partido: mis?.partido ?? null,
      propia: mis?.propia ?? null,
      oficial: mis?.oficial ?? null,
      equipo: mis?.equipo?.totales ?? null,
      equiposPosibles: f.equipo ? [f.equipo._id] : equiposDe(mis),
      lod: f.lod ?? mis?.partido.isRanked ?? false,
      temporada: f.temporada?.nombre ?? null,
      fase: f.fase?.nombre ?? null,
      sets: f.sets ?? [],
    });
  }

  // Sólo planilla propia, o planilla en cero: se muestran, pero no suman a los totales.
  for (const mis of misNumeros) {
    if (porId.has(mis.partido._id)) continue;
    porId.set(mis.partido._id, {
      id: mis.partido._id,
      fecha: mis.partido.fecha,
      fechaConfirmada: mis.partido.fechaConfirmada ?? true,
      nombre: nombreDePartido(mis.partido),
      competencia: mis.partido.competencia?.nombre ?? null,
      fuente: null,
      totales: null,
      partido: mis.partido,
      propia: mis.propia,
      oficial: mis.oficial,
      equipo: mis.equipo?.totales ?? null,
      equiposPosibles: equiposDe(mis),
      lod: mis.partido.isRanked ?? false,
      temporada: null,
      fase: null,
      sets: [],
    });
  }

  return [...porId.values()].sort(porFechaDesc);
};

export const origenDe = (f: PartidoUnificado): Origen => f.fuente ?? (f.propia ? 'propia' : 'sin_numeros');

/** Cada partido entra en "Todas" y en uno solo de los otros filtros: los conteos cierran. */
export const filtrarPorFuente = (filas: PartidoUnificado[], fuente: FuenteFiltro): PartidoUnificado[] =>
  fuente === 'todas' ? filas : filas.filter((f) => origenDe(f) === fuente);

/** Totales de las filas que suman. Los tiles y el hero se calculan sobre esto. */
export const sumarTotales = (filas: PartidoUnificado[]): TotalesFiltrados =>
  filas.reduce<TotalesFiltrados>(
    (acum, f) => {
      if (!f.totales) return acum;
      return {
        partidos: acum.partidos + 1,
        throws: acum.throws + f.totales.throws,
        hits: acum.hits + f.totales.hits,
        outs: acum.outs + f.totales.outs,
        catches: acum.catches + f.totales.catches,
      };
    },
    { partidos: 0, ...SIN_TOTALES },
  );

/**
 * Último partido jugado que suma (la lista ya viene de más nuevo a más viejo). Uno con fecha futura
 * o sin confirmar sólo queda si no hay otro.
 */
export const ultimoQueSuma = (filas: PartidoUnificado[], ahora = new Date()): PartidoUnificado | null => {
  const suman = filas.filter((f) => f.totales !== null);
  const jugado = (f: PartidoUnificado) => f.fechaConfirmada && (fechaDePartido(f.fecha) ?? ahora) <= ahora;
  return suman.find(jugado) ?? suman[0] ?? null;
};

/** Referencia de partido para las acciones aunque el resumen no haya traído el partido completo. */
export const refDelPartido = (f: PartidoUnificado): PartidoRef =>
  f.partido ?? { _id: f.id, fecha: f.fecha ?? "", fechaConfirmada: f.fechaConfirmada, estado: "", competencia: f.competencia ? { _id: "", nombre: f.competencia } : null };

/** Cómo se muestra el origen de los números, en la tarjeta y en el filtro. */
export const ORIGEN_LABEL: Record<Origen, string> = {
  oficial: 'Oficial',
  planilla: 'Planilla del equipo',
  propia: 'Solo tuyo',
  sin_numeros: 'Sin números',
};

export const CAMPO_LABEL: Record<keyof Totales, string> = { throws: 'Throws', hits: 'Hits', outs: 'Outs', catches: 'Catches' };

export const APORTE_LABEL: Record<Aporte['estado'], { texto: string; clase: string }> = {
  pendiente: { texto: 'Esperando al DT', clase: 'bg-amber-100 text-amber-800' },
  aceptado: { texto: 'Aceptado por el DT', clase: 'bg-emerald-100 text-emerald-800' },
  descartado: { texto: 'Descartado por el DT', clase: 'bg-slate-100 text-slate-700' },
};

/** Qué partidos se miran según el selector de la barra. */
export type Contexto = { tipo: 'lod' } | { tipo: 'equipo'; id: string } | { tipo: 'todos'; ids: string[] };

/**
 * Los de LoD van aparte porque se juegan con equipos armados en el momento. La excepción es un
 * partido rankeado que jugaste con uno de tus equipos: cuenta en los dos lados.
 */
export const filtrarPorContexto = (filas: PartidoUnificado[], contexto: Contexto): PartidoUnificado[] => {
  if (contexto.tipo === 'lod') return filas.filter((f) => f.lod);
  if (contexto.tipo === 'equipo') return filas.filter((f) => f.equiposPosibles.includes(contexto.id));
  return filas.filter((f) => !f.lod || f.equiposPosibles.some((id) => contexto.ids.includes(id)));
};

export const anioDe = (f: PartidoUnificado): string =>
  f.fechaConfirmada ? String(fechaDePartido(f.fecha)?.getFullYear() ?? '') : '';

export type Metrica = keyof Totales | 'efectividad';
export const METRICA_LABEL: Record<Metrica, string> = { ...CAMPO_LABEL, efectividad: 'Efectividad' };

/** Efectividad: qué porcentaje de los throws terminó en hit. */
export const valorDe = (t: Totales, metrica: Metrica): number =>
  metrica === 'efectividad' ? (t.throws ? Math.round((t.hits / t.throws) * 100) : 0) : t[metrica];

/** Un carril por competencia con el valor de cada partido. Sin día confirmado no hay dónde ubicarlo. */
export const carrilesPorCompetencia = (filas: PartidoUnificado[], metrica: Metrica): { carriles: Carril[]; sinFecha: number } => {
  const conNumeros = filas.filter((f) => f.totales);
  const carriles = new Map<string, Carril>();
  let sinFecha = 0;
  // Las filas vienen de la más nueva a la más vieja; la línea se lee al revés.
  for (const f of [...conNumeros].reverse()) {
    const momento = f.fechaConfirmada ? fechaDePartido(f.fecha) : null;
    if (!momento || !f.totales) {
      sinFecha += 1;
      continue;
    }
    const totales = f.totales;
    const nombre = f.competencia ?? 'Sin competencia';
    const carril = carriles.get(nombre) ?? { id: nombre, nombre, puntos: [] };
    carriles.set(nombre, carril);
    carril.puntos.push({
      partidoId: f.id,
      momento,
      valor: valorDe(totales, metrica),
      titulo: f.nombre,
      detalle: (Object.keys(CAMPO_LABEL) as (keyof Totales)[]).map((c) => `${CAMPO_LABEL[c]} ${totales[c]}`).join(' · '),
    });
  }
  // Arriba, la que jugaste más recientemente.
  const ultimo = (c: Carril) => c.puntos[c.puntos.length - 1].momento.getTime();
  return { carriles: [...carriles.values()].sort((x, y) => ultimo(y) - ultimo(x)), sinFecha };
};

/** Agrupa por competencia y temporada, en el orden en que vienen (lo más nuevo primero). */
export const agruparPorTorneo = (filas: PartidoUnificado[]) => {
  const grupos = new Map<string, PartidoUnificado[]>();
  for (const f of filas) {
    const titulo = [f.competencia ?? 'Sin competencia', f.temporada].filter(Boolean).join(' · ');
    grupos.set(titulo, [...(grupos.get(titulo) ?? []), f]);
  }
  return [...grupos].map(([titulo, partidos]) => ({ titulo, partidos }));
};
