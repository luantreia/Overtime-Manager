import { CAMPOS, mismosTotales, type Totales } from '../services/misNumerosService';
import { APORTE_LABEL, CAMPO_LABEL, fechaVisible, ORIGEN_LABEL, origenDe, refDelPartido, type Origen, type PartidoUnificado } from '../utils/misPartidos';
import type { MisNumerosApi } from '../hooks/useMisNumeros';

/** Los cuatro números en una fila, con su nombre completo. */
export const TotalesLinea = ({ totales, destacado }: { totales: Totales; destacado?: boolean }) => (
  <ul className={`flex min-w-0 flex-wrap gap-x-4 gap-y-1 text-sm tabular-nums ${destacado ? 'font-semibold text-amber-800' : 'text-slate-700'}`}>
    {CAMPOS.map((c) => (
      <li key={c}>
        <span className="text-xs text-slate-500">{CAMPO_LABEL[c]}</span> <span className="font-semibold">{totales[c]}</span>
      </li>
    ))}
  </ul>
);

const CHIP_FUENTE: Record<Origen, string> = {
  oficial: 'bg-emerald-100 text-emerald-800',
  planilla: 'bg-sky-100 text-sky-800',
  propia: 'bg-slate-100 text-slate-700',
  sin_numeros: 'border border-slate-300 text-slate-600',
};

interface Props {
  fila: PartidoUnificado;
  mis: MisNumerosApi;
}

/**
 * Un partido = una tarjeta. La fuente que suma va como etiqueta. Si además cargaste tus números,
 * se muestra un bloque propio dentro de la misma tarjeta ("también cargaste tus números"), sin una
 * segunda fila para el mismo partido.
 */
const PartidoEstadisticaCard = ({ fila, mis }: Props) => {
  const { propia, totales, oficial, equipo } = fila;
  const tieneOtra = !!totales && !!propia;
  const difiere = tieneOtra && !mismosTotales(totales, propia?.totales);
  const origen = origenDe(fila);
  const aporte = propia?.aporte ?? null;
  const referencia = oficial ?? equipo;

  return (
    <article className="flex min-w-0 flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-card">
      <header className="flex min-w-0 items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <p className="text-xs text-slate-500 [overflow-wrap:anywhere]">
            {fechaVisible(fila.fecha, fila.fechaConfirmada)}
            {fila.fase ? ` · ${fila.fase}` : ''}
          </p>
          <h3 className="mt-0.5 text-base font-semibold text-slate-900 [overflow-wrap:anywhere]">{fila.nombre}</h3>
        </div>
        <span className={`shrink-0 rounded-full px-2.5 py-1 text-center text-xs font-semibold ${CHIP_FUENTE[origen]}`}>
          {ORIGEN_LABEL[origen]}
        </span>
      </header>

      {totales ? (
        <TotalesLinea totales={totales} />
      ) : (
        <p className="text-sm text-slate-500">
          {propia ? 'Sin estadística oficial: tus números no suman a los totales.' : 'Todavía no hay números tuyos en este partido.'}
        </p>
      )}

      {fila.sets.length > 0 ? (
        <details className="rounded-xl border border-slate-200 px-3 text-sm">
          <summary className="flex min-h-[44px] cursor-pointer items-center font-semibold text-brand-700">
            Ver {fila.sets.length === 1 ? '1 set' : `${fila.sets.length} sets`}
          </summary>
          <ul className="space-y-2 pb-3">
            {fila.sets.map((s) => (
              <li key={s.numero}>
                <p className="text-xs font-semibold text-slate-600">Set {s.numero}</p>
                <TotalesLinea totales={s} />
              </li>
            ))}
          </ul>
        </details>
      ) : null}

      {propia ? (
        <div className="space-y-2 rounded-xl bg-slate-50 p-3">
          <p className="text-xs font-semibold text-slate-600">
            {tieneOtra ? 'También cargaste tus números' : 'Tus números'}
          </p>
          <TotalesLinea totales={propia.totales} destacado={difiere} />
          {difiere && referencia ? (
            <p className="text-xs text-amber-800">No coinciden con la estadística que suma.</p>
          ) : null}
          {aporte ? (
            <span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${APORTE_LABEL[aporte.estado].clase}`}>
              {APORTE_LABEL[aporte.estado].texto}
            </span>
          ) : null}
        </div>
      ) : null}

      <Acciones fila={fila} mis={mis} />
    </article>
  );
};

/** Acciones de la planilla propia. Todas con 44 px de alto. */
const Acciones = ({ fila, mis }: { fila: PartidoUnificado; mis: MisNumerosApi }) => {
  const { propia } = fila;
  const boton =
    'inline-flex min-h-[44px] min-w-0 items-center justify-center rounded-lg px-2 text-center text-sm font-semibold transition disabled:opacity-50';

  if (!propia) {
    return (
      <button
        type="button"
        disabled={mis.ocupado}
        onClick={() => void mis.empezarEn(refDelPartido(fila))}
        // Principal sólo si faltan los números: si ya los cargó el equipo, cargar los propios es opcional.
        className={`${boton} w-full ${
          fila.totales ? 'border border-slate-300 bg-white text-slate-700 hover:bg-slate-50' : 'bg-brand-600 text-white hover:bg-brand-700'
        }`}
      >
        Cargar mis números
      </button>
    );
  }

  const pendiente = propia.aporte?.estado === 'pendiente';
  return (
    <div className="grid min-w-0 grid-cols-[minmax(0,1fr)_minmax(0,1fr)] gap-2">
      <button
        type="button"
        disabled={mis.ocupado}
        onClick={() =>
          mis.editarPlanilla(refDelPartido(fila), propia.planillaId, propia.totales, propia.notas)
        }
        className={`${boton} border border-slate-300 bg-white text-slate-800 hover:bg-slate-50`}
      >
        Editar
      </button>
      {pendiente ? (
        <button
          type="button"
          disabled={mis.ocupado}
          onClick={() => void mis.retirar(propia.planillaId)}
          className={`${boton} border border-slate-300 bg-white text-slate-700 hover:bg-slate-50`}
        >
          Retirar aporte
        </button>
      ) : (
        <button
          type="button"
          disabled={mis.ocupado}
          title="El cuerpo técnico de tu equipo los ve y decide si los suma a la planilla del equipo"
          onClick={() => void mis.aportar(propia.planillaId)}
          className={`${boton} bg-brand-600 text-white hover:bg-brand-700`}
        >
          {propia.aporte ? 'Aportar de nuevo' : 'Aportar al DT'}
        </button>
      )}
    </div>
  );
};

export default PartidoEstadisticaCard;
