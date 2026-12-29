import { CAMPOS } from '../services/misNumerosService';
import { CAMPO_LABEL, type TotalesFiltrados } from '../utils/misPartidos';

/** Los cuatro números de los partidos que suman (con el filtro aplicado). Entran en una fila en 320 px. */
const TotalesCompactos = ({ totales }: { totales: TotalesFiltrados }) => (
  <section aria-label="Totales" className="min-w-0 space-y-2">
    <p className="text-sm text-slate-600">
      {totales.partidos === 1 ? 'Total de 1 partido con números' : `Total de ${totales.partidos.toLocaleString('es-AR')} partidos con números`}
    </p>
    <dl className="grid min-w-0 grid-cols-[repeat(4,minmax(0,1fr))] gap-2 sm:gap-4">
      {CAMPOS.map((c) => (
        <div key={c} className="min-w-0 rounded-2xl border border-slate-200 bg-white px-1 py-3 text-center shadow-card">
          <dt className="text-xs text-slate-500">{CAMPO_LABEL[c]}</dt>
          <dd className="mt-1 text-lg font-semibold tabular-nums text-slate-900 sm:text-xl">{totales[c].toLocaleString('es-AR')}</dd>
        </div>
      ))}
    </dl>
  </section>
);

export default TotalesCompactos;
