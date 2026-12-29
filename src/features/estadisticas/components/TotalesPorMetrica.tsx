import { useMemo, useState } from 'react';
import LineaTiempo from './LineaTiempo';
import { carrilesPorCompetencia, METRICA_LABEL, valorDe, type Metrica, type PartidoUnificado, type TotalesFiltrados } from '../utils/misPartidos';

const METRICAS = Object.keys(METRICA_LABEL) as Metrica[];
const mostrar = (m: Metrica, v: number) => `${v.toLocaleString('es-AR')}${m === 'efectividad' ? '%' : ''}`;

interface Props {
  filas: PartidoUnificado[];
  totales: TotalesFiltrados;
  /** Filtros puestos, para leerlos sin abrir el panel. */
  filtros: string[];
}

/** Los totales de lo filtrado; al tocar uno se ve partido a partido, con un carril por competencia. */
const TotalesPorMetrica = ({ filas, totales, filtros }: Props) => {
  const [metrica, setMetrica] = useState<Metrica>('hits');
  const { carriles, sinFecha } = useMemo(() => carrilesPorCompetencia(filas, metrica), [filas, metrica]);
  const bajada = [
    totales.partidos === 1 ? '1 partido' : `${totales.partidos.toLocaleString('es-AR')} partidos`,
    ...(sinFecha ? [`${sinFecha} sin fecha, fuera del gráfico`] : []),
    ...filtros,
  ].join(' · ');

  return (
    <>
      <div role="group" aria-label="Elegí qué ver en el tiempo" className="grid min-w-0 shrink-0 grid-cols-5 gap-1 sm:gap-4">
        {METRICAS.map((m) => (
          <button
            key={m}
            type="button"
            aria-pressed={m === metrica}
            onClick={() => setMetrica(m)}
            className={`min-w-0 rounded-xl border bg-white py-1.5 text-center shadow-card sm:py-3 ${
              m === metrica ? 'border-brand-600 ring-1 ring-brand-600' : 'border-slate-200 hover:border-slate-400'
            }`}
          >
            <span className="block text-2xs text-slate-600 sm:text-xs">{METRICA_LABEL[m]}</span>
            <span className="block text-base font-semibold tabular-nums text-slate-900 sm:text-xl">{mostrar(m, valorDe(totales, m))}</span>
          </button>
        ))}
      </div>
      {carriles.length ? (
        <LineaTiempo titulo={`${METRICA_LABEL[metrica]}, partido a partido`} bajada={bajada} carriles={carriles} formato={(v) => mostrar(metrica, v)} desdeCero />
      ) : (
        <p className="flex min-h-0 flex-1 items-center justify-center rounded-2xl border border-dashed border-slate-200 bg-white px-4 text-center text-sm text-slate-600">
          Los partidos con números todavía no tienen fecha confirmada, así que no se pueden ubicar en el tiempo.
        </p>
      )}
    </>
  );
};

export default TotalesPorMetrica;
