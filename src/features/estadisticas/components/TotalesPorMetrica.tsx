import { useMemo, useState } from 'react';
import LineaTiempo from './LineaTiempo';
import { carrilesPorCompetencia, METRICA_LABEL, valorDe, type Metrica, type PartidoUnificado, type TotalesFiltrados } from '../utils/misPartidos';

const METRICAS = Object.keys(METRICA_LABEL) as Metrica[];
const mostrar = (m: Metrica, v: number) => `${v.toLocaleString('es-AR')}${m === 'efectividad' ? '%' : ''}`;

/** Los totales de lo filtrado; al tocar uno se ve partido a partido, con un carril por competencia. */
const TotalesPorMetrica = ({ filas, totales }: { filas: PartidoUnificado[]; totales: TotalesFiltrados }) => {
  const [metrica, setMetrica] = useState<Metrica>('hits');
  const { carriles, sinFecha } = useMemo(() => carrilesPorCompetencia(filas, metrica), [filas, metrica]);

  return (
    <section aria-label="Totales y línea de tiempo" className="min-w-0 space-y-3">
      <p className="text-sm text-slate-600">
        {totales.partidos === 1 ? 'Total de 1 partido con números' : `Total de ${totales.partidos.toLocaleString('es-AR')} partidos con números`}
      </p>
      <div role="group" aria-label="Elegí qué ver en el tiempo" className="grid min-w-0 grid-cols-3 gap-2 sm:grid-cols-5 sm:gap-4">
        {METRICAS.map((m) => (
          <button
            key={m}
            type="button"
            aria-pressed={m === metrica}
            onClick={() => setMetrica(m)}
            className={`min-w-0 rounded-2xl border bg-white px-1 py-3 text-center shadow-card ${
              m === metrica ? 'border-brand-600 ring-1 ring-brand-600' : 'border-slate-200 hover:border-slate-400'
            }`}
          >
            <span className="block text-xs text-slate-500">{METRICA_LABEL[m]}</span>
            <span className="mt-1 block text-lg font-semibold tabular-nums text-slate-900 sm:text-xl">{mostrar(m, valorDe(totales, m))}</span>
          </button>
        ))}
      </div>
      <LineaTiempo titulo={`${METRICA_LABEL[metrica]}, partido a partido`} carriles={carriles} formato={(v) => mostrar(metrica, v)} desdeCero />
      {sinFecha > 0 ? (
        <p className="text-xs text-slate-600">
          {sinFecha === 1 ? '1 partido sin fecha confirmada no aparece' : `${sinFecha} partidos sin fecha confirmada no aparecen`} en la línea de tiempo.
        </p>
      ) : null}
    </section>
  );
};

export default TotalesPorMetrica;
