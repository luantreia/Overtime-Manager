import { ORIGEN_LABEL, type FuenteFiltro } from '../utils/misPartidos';

const OPCIONES: { valor: FuenteFiltro; texto: string }[] = [
  { valor: 'todas', texto: 'Todas' },
  { valor: 'oficial', texto: ORIGEN_LABEL.oficial },
  { valor: 'planilla', texto: ORIGEN_LABEL.planilla },
  { valor: 'propia', texto: ORIGEN_LABEL.propia },
  { valor: 'sin_numeros', texto: ORIGEN_LABEL.sin_numeros },
];
/** Los que no suman sólo aparecen si hay alguno. */
const OPCIONALES: FuenteFiltro[] = ['propia', 'sin_numeros'];

interface Props {
  valor: FuenteFiltro;
  onChange: (valor: FuenteFiltro) => void;
  /** Cantidad de partidos por opción, con el resto de filtros aplicados. */
  conteo: Record<FuenteFiltro, number>;
}

/**
 * Chips de fuente, de 44 px de alto. Los totales y el gráfico se recalculan si la opción elegida suma.
 */
const FiltroFuente = ({ valor, onChange, conteo }: Props) => (
  <div className="min-w-0">
    <p aria-hidden="true" className="text-xs font-semibold text-slate-600">Fuente</p>
    <div
      role="group"
      aria-label="Filtrar por fuente"
      className="mt-1 flex flex-wrap gap-2"
    >
      {OPCIONES.filter((o) => !OPCIONALES.includes(o.valor) || conteo[o.valor] > 0 || valor === o.valor).map((o) => {
        const activo = valor === o.valor;
        return (
          <button
            key={o.valor}
            type="button"
            aria-pressed={activo}
            onClick={() => onChange(o.valor)}
            className={`inline-flex min-h-[44px] shrink-0 items-center gap-2 rounded-full border px-4 text-sm font-semibold transition ${
              activo
                ? 'border-brand-600 bg-brand-600 text-white'
                : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
            }`}
          >
            {o.texto}
            <span className={`text-xs tabular-nums ${activo ? 'text-brand-50' : 'text-slate-500'}`}>{conteo[o.valor]}</span>
          </button>
        );
      })}
    </div>
    {OPCIONALES.some((o) => conteo[o] > 0) ? (
      <p className="mt-2 text-xs text-slate-600">«{ORIGEN_LABEL.propia}» y «{ORIGEN_LABEL.sin_numeros}» filtran la lista de partidos, pero no cambian los totales ni el gráfico.</p>
    ) : null}
  </div>
);

export default FiltroFuente;
