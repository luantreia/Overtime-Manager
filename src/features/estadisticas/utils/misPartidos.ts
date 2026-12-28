import type { FilaMisNumeros, PartidoRef, Totales, Aporte } from '../services/misNumerosService';
import { diaPartido, fechaDePartido, formatFechaPartido } from '../../../shared/utils/fechaPartido';

/**
 * Una sola superficie: cada partido aparece una vez. Une dos fuentes de datos por id de partido:
 * - el resumen del jugador (una fila por partido con la fuente ya resuelta: oficial o planilla del equipo);
 * - "Mis números" (el partido completo, con competencia, oficial, planilla propia y aporte).
 */

export type FuenteFiltro = 'todas' | 'oficial' | 'planilla';
export type FuenteResuelta = 'oficial' | 'planilla';

/** Fila de `estadisticasPorPartido` del backend (filasJugadorService.js). */
export interface FilaResumenPartido {
  _id: string;
  fecha: string | null;
  nombrePartido: string;
  fuente: FuenteResuelta;
  throws: number;
  hits: number;
  outs: number;
  catches: number;
}

export interface PartidoUnificado {
  id: string;
  fecha: string | null;
  nombre: string;
  competencia: string | null;
  /** Fuente que suma a los totales. `null`: sólo hay planilla propia, no suma. */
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
}

export interface TotalesFiltrados extends Totales {
  partidos: number;
}

const SIN_TOTALES: Totales = { throws: 0, hits: 0, outs: 0, catches: 0 };

/** Nombre del partido. Nunca "Local vs Visitante" inventado: si falta, competencia y fecha. */
export const nombreDePartido = (p: PartidoRef | null | undefined): string => {
  if (!p) return 'Partido sin nombre';
  if (p.nombre) return p.nombre;
  const contexto = [p.competencia?.nombre, formatFechaPartido(diaPartido(p.fecha))].filter(Boolean).join(' · ');
  return contexto || 'Partido sin nombre';
};

const porFechaDesc = (a: PartidoUnificado, b: PartidoUnificado) =>
  (fechaDePartido(b.fecha)?.getTime() ?? 0) - (fechaDePartido(a.fecha)?.getTime() ?? 0);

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
      nombre: f.nombrePartido || nombreDePartido(mis?.partido),
      competencia: mis?.partido.competencia?.nombre ?? null,
      fuente: f.fuente,
      totales: { throws: f.throws, hits: f.hits, outs: f.outs, catches: f.catches },
      partido: mis?.partido ?? null,
      propia: mis?.propia ?? null,
      oficial: mis?.oficial ?? null,
      equipo: mis?.equipo?.totales ?? null,
    });
  }

  // Partidos donde sólo hay planilla propia: se muestran, pero no suman a los totales.
  for (const mis of misNumeros) {
    if (porId.has(mis.partido._id)) continue;
    porId.set(mis.partido._id, {
      id: mis.partido._id,
      fecha: mis.partido.fecha,
      nombre: nombreDePartido(mis.partido),
      competencia: mis.partido.competencia?.nombre ?? null,
      fuente: null,
      totales: null,
      partido: mis.partido,
      propia: mis.propia,
      oficial: mis.oficial,
      equipo: mis.equipo?.totales ?? null,
    });
  }

  return [...porId.values()].sort(porFechaDesc);
};

/** Filtra por la fuente que suma. "Todas" no excluye nada. Las filas sin fuente sólo entran en "Todas". */
export const filtrarPorFuente = (filas: PartidoUnificado[], fuente: FuenteFiltro): PartidoUnificado[] =>
  fuente === 'todas' ? filas : filas.filter((f) => f.fuente === fuente);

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

/** Último partido que suma (la lista ya viene ordenada de más nuevo a más viejo). */
export const ultimoQueSuma = (filas: PartidoUnificado[]): PartidoUnificado | null =>
  filas.find((f) => f.totales !== null) ?? null;

/** Referencia de partido para las acciones aunque el resumen no haya traído el partido completo. */
export const refDelPartido = (f: PartidoUnificado): PartidoRef =>
  f.partido ?? { _id: f.id, fecha: f.fecha ?? "", estado: "", competencia: f.competencia ? { _id: "", nombre: f.competencia } : null };

/** Cómo se muestra la fuente de un partido. */
export const etiquetaFuente = (fuente: FuenteResuelta | null): string => {
  if (fuente === 'oficial') return 'Oficial';
  if (fuente === 'planilla') return 'Planilla del equipo';
  return 'Solo tuyo';
};

export const APORTE_LABEL: Record<Aporte['estado'], { texto: string; clase: string }> = {
  pendiente: { texto: 'Esperando al DT', clase: 'bg-amber-100 text-amber-800' },
  aceptado: { texto: 'Aceptado por el DT', clase: 'bg-emerald-100 text-emerald-800' },
  descartado: { texto: 'Descartado por el DT', clase: 'bg-slate-100 text-slate-700' },
};
