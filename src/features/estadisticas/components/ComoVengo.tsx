import { Link } from 'react-router-dom';
import { fechaDePartido } from '../../../shared/utils/fechaPartido';
import {
  fraseDe, JUEGO_LABEL, METRICAS_JUEGO, mostrarValor, rendimiento, VENTANA,
  type Cambio, type ConNumeros, type MetricaJuego, type Tendencia,
} from '../utils/rendimiento';

const CAMBIO: Record<Cambio, { texto: string; clase: string }> = {
  mejor: { texto: 'mejor', clase: 'text-emerald-700' },
  peor: { texto: 'peor', clase: 'text-rose-700' },
  igual: { texto: 'igual', clase: 'text-slate-600' },
};
const dia = (f: ConNumeros) => {
  const d = fechaDePartido(f.fecha);
  return d ? `${d.getDate()}/${d.getMonth() + 1}` : '';
};

interface Props {
  tendencia: Tendencia;
  /** Qué partidos entran, para leerlo sin abrir los filtros. */
  filtros: string;
  metrica: MetricaJuego;
  onMetrica: (m: MetricaJuego) => void;
}

/** Tus últimos partidos contra los anteriores. Cada número elige qué se ve en las barras. */
const ComoVengo = ({ tendencia, filtros, metrica, onMetrica }: Props) => {
  const { ultimos, anteriores, metricas } = tendencia;
  // Sin comparación, `ultimos` son todos: con más no entra ninguna barra legible.
  const grupos = [
    { titulo: `${anteriores.length} anteriores`, filas: [...anteriores].reverse(), clase: 'bg-slate-400' },
    { titulo: anteriores.length ? `Últimos ${ultimos.length}` : 'Tus partidos', filas: ultimos.slice(0, VENTANA * 2).reverse(), clase: 'bg-brand-600' },
  ].filter((g) => g.filas.length);
  const max = Math.max(1, ...grupos.flatMap((g) => g.filas.map((f) => rendimiento([f], metrica) ?? 0)));

  return (
    <>
      <div className="shrink-0">
        <h2 className="text-lg font-semibold leading-snug text-slate-900 sm:text-xl">{fraseDe(tendencia)}</h2>
        <p className="text-xs text-slate-600 sm:text-sm">
          {anteriores.length ? `Tus últimos ${ultimos.length} partidos contra los ${anteriores.length} anteriores` : 'Promedio por partido'}
          {filtros ? ` · ${filtros}` : ''}
        </p>
      </div>
      <div role="group" aria-label="Qué ver en el gráfico" className="grid shrink-0 grid-cols-4 gap-1 sm:gap-4">
        {METRICAS_JUEGO.map((m) => {
          const { ahora, antes, cambio } = metricas[m];
          return (
            <button
              key={m}
              type="button"
              aria-pressed={m === metrica}
              onClick={() => onMetrica(m)}
              className={`min-w-0 rounded-xl border py-1.5 text-center shadow-card sm:py-3 ${m === metrica ? 'border-brand-600 bg-brand-50' : 'border-slate-200 bg-white hover:border-slate-400'}`}
            >
              <span className="block text-2xs text-slate-700 sm:text-xs">{JUEGO_LABEL[m]}</span>
              <span className="block text-xl font-semibold tabular-nums text-slate-900 sm:text-2xl">{mostrarValor(m, ahora)}</span>
              {cambio ? (
                <span className={`block text-2xs font-semibold sm:text-xs ${CAMBIO[cambio].clase}`}>
                  {CAMBIO[cambio].texto}
                  <span className="block font-normal text-slate-600">antes {mostrarValor(m, antes)}</span>
                </span>
              ) : null}
            </button>
          );
        })}
      </div>
      <section aria-label={`${JUEGO_LABEL[metrica]} partido a partido`} className="flex min-h-0 flex-1 flex-col rounded-2xl border border-slate-200 bg-white p-3 shadow-card sm:p-4">
        <h3 className="shrink-0 text-sm font-semibold text-slate-900">{JUEGO_LABEL[metrica]} partido a partido</h3>
        <div className="flex min-h-0 flex-1 gap-3">
          {grupos.map((g) => (
            <div key={g.titulo} className="flex min-w-0 flex-col" style={{ flex: g.filas.length }}>
              <ul className="flex min-h-0 flex-1 gap-1 sm:gap-2">
                {g.filas.map((f) => {
                  const valor = rendimiento([f], metrica);
                  return (
                    <li key={f.id} className="min-w-0 max-w-[6rem] flex-1">
                      <Link
                        to={`/partidos/${f.id}`}
                        title={f.nombre}
                        aria-label={`${f.nombre}, ${dia(f)}: ${JUEGO_LABEL[metrica]} ${mostrarValor(metrica, valor)}`}
                        className="flex h-full flex-col rounded-md hover:bg-slate-100"
                      >
                        <span className="relative mt-5 block min-h-0 flex-1 border-b border-slate-300">
                          <span className={`absolute inset-x-0 bottom-0 mx-auto max-w-[2.5rem] rounded-t ${g.clase}`} style={{ height: `${((valor ?? 0) / max) * 100}%` }}>
                            <span className="absolute inset-x-0 bottom-full text-center text-2xs font-semibold tabular-nums text-slate-800 sm:text-xs">{mostrarValor(metrica, valor)}</span>
                          </span>
                        </span>
                        <span className="block shrink-0 py-0.5 text-center text-2xs tabular-nums text-slate-600">{dia(f)}</span>
                      </Link>
                    </li>
                  );
                })}
              </ul>
              <p className="shrink-0 truncate text-center text-2xs font-semibold text-slate-700 sm:text-xs">
                <span aria-hidden="true" className={`mr-1 inline-block h-2 w-2 rounded-sm ${g.clase}`} />{g.titulo}
              </p>
            </div>
          ))}
        </div>
      </section>
    </>
  );
};

export default ComoVengo;
