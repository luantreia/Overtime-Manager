import { useState } from 'react';
import { evolucion, METRICA_LABEL, valorDe, type Metrica, type PartidoUnificado, type TotalesFiltrados } from '../utils/misPartidos';

const METRICAS = Object.keys(METRICA_LABEL) as Metrica[];
const mostrar = (m: Metrica, v: number) => `${v.toLocaleString('es-AR')}${m === 'efectividad' ? '%' : ''}`;

/** Los totales de lo filtrado; al tocar uno se ve su evolución en el tiempo. */
const EvolucionEstadisticas = ({ filas, totales }: { filas: PartidoUnificado[]; totales: TotalesFiltrados }) => {
  const [metrica, setMetrica] = useState<Metrica>('hits');
  const { por, puntos } = evolucion(filas);
  const valores = puntos.map((p) => valorDe(p.totales, metrica));
  const max = Math.max(1, ...valores);

  return (
    <section aria-label="Totales y evolución" className="min-w-0 space-y-3">
      <p className="text-sm text-slate-600">
        {totales.partidos === 1 ? 'Total de 1 partido con números' : `Total de ${totales.partidos.toLocaleString('es-AR')} partidos con números`}
      </p>
      <div role="group" aria-label="Elegí qué evolución ver" className="grid min-w-0 grid-cols-3 gap-2 sm:grid-cols-5 sm:gap-4">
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
      {puntos.length > 1 ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-card">
          <h2 className="text-base font-semibold text-slate-900">{METRICA_LABEL[metrica]} por {por === 'mes' ? 'mes' : 'año'}</h2>
          <ul className="mt-3 flex h-40 items-end gap-1 sm:gap-3">
            {puntos.map((p, i) => (
              <li key={p.clave} className="flex min-w-0 flex-1 flex-col items-center gap-1">
                <span className="text-xs font-semibold tabular-nums text-slate-900">{mostrar(metrica, valores[i])}</span>
                <span aria-hidden="true" className="w-full max-w-[3.5rem] rounded-t bg-brand-600" style={{ height: Math.max(2, (valores[i] / max) * 96) }} />
                <span className="text-center text-2xs leading-tight text-slate-600">{p.etiqueta}</span>
              </li>
            ))}
          </ul>
        </div>
      ) : null}
    </section>
  );
};

export default EvolucionEstadisticas;
