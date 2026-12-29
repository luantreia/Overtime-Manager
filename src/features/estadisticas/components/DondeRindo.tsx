import Chips from './Chips';
import {
  compararPor, DIMENSION_LABEL, DIMENSIONES, JUEGO_LABEL, METRICAS_JUEGO, MINIMO, mostrarValor, type Dimension,
} from '../utils/rendimiento';
import type { PartidoUnificado } from '../utils/misPartidos';

interface Props {
  /** Ya sin el filtro de la dimensión elegida: comparar años con un año filtrado deja uno solo. */
  filas: PartidoUnificado[];
  filtros: string;
  dimension: Dimension;
  onDimension: (d: Dimension) => void;
}

/** Los mismos números, separados por modalidad, categoría, año o torneo. */
const DondeRindo = ({ filas, filtros, dimension, onDimension }: Props) => {
  const grupos = compararPor(filas, dimension);
  const hayMejor = grupos.some((g) => g.mejorEn.length);
  return (
    <>
      <Chips etiqueta="Comparar por" opciones={DIMENSIONES.map((d) => ({ valor: d, texto: DIMENSION_LABEL[d] }))} valor={dimension} onChange={onDimension} />
      {grupos.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-slate-200 bg-white px-4 py-8 text-center text-sm text-slate-600">
          Ninguno de estos partidos tiene {DIMENSION_LABEL[dimension].toLowerCase()}.
        </p>
      ) : (
        <div className="rounded-2xl border border-slate-200 bg-white shadow-card">
          <table className="w-full table-fixed text-sm">
            <caption className="px-3 pt-3 text-left text-xs text-slate-600 sm:px-4">
              Promedio por partido{filtros ? ` · ${filtros}` : ''}
            </caption>
            <thead>
              <tr className="text-2xs text-slate-600 sm:text-xs">
                <th scope="col" className="w-[31%] px-3 py-2 text-left font-semibold sm:px-4">{DIMENSION_LABEL[dimension]}</th>
                {METRICAS_JUEGO.map((m) => <th key={m} scope="col" className={`py-2 text-center font-semibold ${m === 'efectividad' ? 'w-[22%]' : ''}`}>{JUEGO_LABEL[m]}</th>)}
              </tr>
            </thead>
            <tbody>
              {grupos.map((g) => (
                <tr key={g.nombre} className="border-t border-slate-200">
                  <th scope="row" className="px-3 py-3 text-left font-semibold text-slate-900 [overflow-wrap:anywhere] sm:px-4">
                    {g.nombre}
                    <span className="block text-xs font-normal text-slate-600">{g.partidos === 1 ? '1 partido' : `${g.partidos} partidos`}</span>
                  </th>
                  {METRICAS_JUEGO.map((m) => {
                    const mejor = g.mejorEn.includes(m);
                    return (
                      <td key={m} className="px-1 py-3 text-center tabular-nums">
                        <span className={`inline-block rounded-md px-1.5 py-0.5 ${mejor ? 'bg-emerald-100 font-bold text-emerald-900' : 'text-slate-800'}`}>
                          {mostrarValor(m, g.valores[m])}
                          {mejor ? <span className="sr-only"> (el mejor)</span> : null}
                        </span>
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {grupos.length > 0 ? (
        <p className="text-xs text-slate-600">
          {hayMejor ? 'En verde, tu mejor valor. ' : ''}Se marca desde {MINIMO} partidos por fila. En outs, menos es mejor.
        </p>
      ) : null}
    </>
  );
};

export default DondeRindo;
