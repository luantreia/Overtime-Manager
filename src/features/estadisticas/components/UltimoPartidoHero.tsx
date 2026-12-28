import { Link } from 'react-router-dom';
import { diaPartido, formatFechaPartido } from '../../../shared/utils/fechaPartido';
import { CAMPOS } from '../services/misNumerosService';
import { etiquetaFuente, type PartidoUnificado } from '../utils/misPartidos';

/** Responde "¿cómo me fue?": el último partido que suma, con sus números. */
const UltimoPartidoHero = ({ fila }: { fila: PartidoUnificado | null }) => {
  if (!fila || !fila.totales) {
    return (
      <section aria-label="Último partido" className="rounded-2xl border border-dashed border-slate-200 bg-white px-4 py-5 text-sm text-slate-500">
        Cuando haya un partido con estadísticas, lo vas a ver acá.
      </section>
    );
  }

  const t = fila.totales;
  return (
    <section aria-label="Último partido" className="min-w-0 rounded-2xl border border-slate-200 bg-white p-4 shadow-card">
      <p className="text-xs font-semibold uppercase tracking-wide text-slate-500 [overflow-wrap:anywhere]">
        Último partido{fila.fecha ? ` · ${formatFechaPartido(diaPartido(fila.fecha))}` : ''}
      </p>
      <h2 className="mt-1 text-lg font-semibold text-slate-900 [overflow-wrap:anywhere]">{fila.nombre}</h2>
      <p className="mt-0.5 text-xs text-slate-500">{etiquetaFuente(fila.fuente)}</p>

      <dl className="mt-3 grid grid-cols-[repeat(4,minmax(0,1fr))] gap-2 text-center tabular-nums">
        {CAMPOS.map((c) => (
          <div key={c} className="min-w-0 rounded-xl bg-slate-50 py-2">
            <dt className="text-xs text-slate-500 [overflow-wrap:anywhere]">{ETIQUETA[c]}</dt>
            <dd className="text-lg font-semibold text-slate-900">{t[c]}</dd>
          </div>
        ))}
      </dl>

      <Link
        to={`/partidos/${fila.id}`}
        className="mt-3 flex min-h-[44px] items-center justify-center rounded-lg border border-slate-300 text-sm font-semibold text-brand-600 hover:bg-slate-50"
      >
        Ver partido ›
      </Link>
    </section>
  );
};

const ETIQUETA: Record<(typeof CAMPOS)[number], string> = {
  throws: 'Throws',
  hits: 'Hits',
  outs: 'Outs',
  catches: 'Catches',
};

export default UltimoPartidoHero;
