import type { FuenteFiltro } from '../utils/misPartidos';

const OPCIONES: { valor: FuenteFiltro; texto: string }[] = [
  { valor: 'todas', texto: 'Todas' },
  { valor: 'oficial', texto: 'Oficial' },
  { valor: 'planilla', texto: 'Planilla del equipo' },
];

interface Props {
  valor: FuenteFiltro;
  onChange: (valor: FuenteFiltro) => void;
  /** Cantidad de partidos por opción, con el resto de filtros aplicados. */
  conteo: Record<FuenteFiltro, number>;
}

/**
 * Chips de fuente. Quedan pegados arriba al hacer scroll para poder cambiar la fuente sin volver.
 * Cada chip tiene 44 px de alto. Los totales y el hero se recalculan con la opción elegida.
 */
const FiltroFuente = ({ valor, onChange, conteo }: Props) => (
  <div className="sticky top-[var(--alto-header,0px)] z-10 -mx-4 w-auto min-w-0 border-b border-slate-200 bg-slate-50/95 px-4 py-2 backdrop-blur sm:mx-0 sm:px-0">
    <div
      role="group"
      aria-label="Filtrar por fuente"
      className="flex w-full min-w-0 gap-2 overflow-x-auto pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
    >
      {OPCIONES.map((o) => {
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
  </div>
);

export default FiltroFuente;
