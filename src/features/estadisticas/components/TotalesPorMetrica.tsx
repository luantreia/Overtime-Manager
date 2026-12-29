import { useMemo, useState } from 'react';
import LineaTiempo from './LineaTiempo';
import { CAMPOS } from '../services/misNumerosService';
import { carrilesPorCompetencia, COLOR_METRICA, METRICA_LABEL, valorDe, type Metrica, type PartidoUnificado, type TotalesFiltrados } from '../utils/misPartidos';

const METRICAS = Object.keys(METRICA_LABEL) as Metrica[];
const mostrar = (m: Metrica, v: number) => `${v.toLocaleString('es-AR')}${m === 'efectividad' ? '%' : ''}`;

interface Props {
  filas: PartidoUnificado[];
  totales: TotalesFiltrados;
  /** Filtros puestos, para leerlos sin abrir el panel. */
  filtros: string[];
}

/** Los totales de lo filtrado. Son también la leyenda del gráfico: cada uno prende o apaga su línea. */
const TotalesPorMetrica = ({ filas, totales, filtros }: Props) => {
  const [prendidas, setPrendidas] = useState<Metrica[]>([...CAMPOS]);
  const { carriles, sinFecha } = useMemo(() => carrilesPorCompetencia(filas), [filas]);
  const bajada = [
    totales.partidos === 1 ? '1 partido' : `${totales.partidos.toLocaleString('es-AR')} partidos`,
    ...(sinFecha ? [`${sinFecha} sin fecha, fuera del gráfico`] : []),
    ...filtros,
  ].join(' · ');

  // La efectividad es un porcentaje: no comparte escala con las cantidades, así que se ve sola.
  // Apagar la última línea las vuelve a prender todas, para no dejar el gráfico vacío.
  const alternar = (m: Metrica) => setPrendidas((antes) => {
    const estaba = antes.includes(m);
    if (m === 'efectividad') return estaba ? [...CAMPOS] : [m];
    if (antes.includes('efectividad')) return [m];
    const ahora = estaba ? antes.filter((x) => x !== m) : [...antes, m];
    return ahora.length ? ahora : [...CAMPOS];
  });
  const series = METRICAS.filter((m) => prendidas.includes(m)).map((m) => ({ id: m, nombre: METRICA_LABEL[m], color: COLOR_METRICA[m], punteada: m === 'catches' }));

  return (
    <>
      <div role="group" aria-label="Elegí qué líneas ver" className="grid min-w-0 shrink-0 grid-cols-5 gap-1 sm:gap-4">
        {METRICAS.map((m) => {
          const prendida = prendidas.includes(m);
          return (
            <button
              key={m}
              type="button"
              aria-pressed={prendida}
              onClick={() => alternar(m)}
              className="min-w-0 rounded-xl border border-slate-200 bg-white py-1.5 text-center shadow-card hover:border-slate-400 sm:py-3"
              style={prendida ? { borderColor: COLOR_METRICA[m], backgroundColor: `${COLOR_METRICA[m]}1f` } : undefined}
            >
              <span className="block text-2xs text-slate-700 sm:text-xs">{METRICA_LABEL[m]}</span>
              <span className="block text-base font-semibold tabular-nums text-slate-900 sm:text-xl">{mostrar(m, valorDe(totales, m))}</span>
              <span
                aria-hidden="true"
                className={`mx-auto block w-6 border-t-2 ${m === 'catches' ? 'border-dashed' : ''}`}
                style={{ borderColor: prendida ? COLOR_METRICA[m] : '#cbd5e1' }}
              />
            </button>
          );
        })}
      </div>
      {carriles.length ? (
        <LineaTiempo
          titulo="Partido a partido"
          bajada={bajada}
          carriles={carriles}
          series={series}
          formato={(v) => mostrar(prendidas.includes('efectividad') ? 'efectividad' : 'hits', v)}
          desdeCero
        />
      ) : (
        <p className="flex min-h-0 flex-1 items-center justify-center rounded-2xl border border-dashed border-slate-200 bg-white px-4 text-center text-sm text-slate-600">
          Los partidos con números todavía no tienen fecha confirmada, así que no se pueden ubicar en el tiempo.
        </p>
      )}
    </>
  );
};

export default TotalesPorMetrica;
