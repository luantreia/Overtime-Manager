import { useState, type FC } from 'react';
import GraficoEstadisticasSet from '../../../estadisticas/components/GraficoEstadisticasSet';
import { accionable } from '../../../../shared/utils/accionable';

interface SetPartidoResumen {
  _id: string;
  numeroSet: number;
  estadoSet: string;
  ganadorSet: string;
}

const ETIQUETAS_ESTADO_SET: Record<string, string> = {
  en_juego: 'En juego',
  finalizado: 'Finalizado',
};

const etiquetaEstadoSet = (estado: string): string => ETIQUETAS_ESTADO_SET[estado] ?? estado;

// Solo lectura: el jugador ve los sets y sus estadísticas, no los carga.
interface SeccionEstadisticasSetASetProps {
  sets?: SetPartidoResumen[];
  nombreLocal?: string;
  nombreVisitante?: string;
}

export const SeccionEstadisticasSetASet: FC<SeccionEstadisticasSetASetProps> = ({
  sets = [],
  nombreLocal = 'Local',
  nombreVisitante = 'Visitante',
}) => {
  const [setsExpandidos, setSetsExpandidos] = useState<Record<string, boolean>>({});

  const etiquetaGanador = (ganador: string): string => {
    switch (ganador) {
      case 'local':
        return nombreLocal;
      case 'visitante':
        return nombreVisitante;
      case 'empate':
        return 'Empate';
      case 'pendiente':
        return 'Pendiente';
      default:
        return ganador;
    }
  };

  return (
    <div className="bg-purple-50 border border-purple-200 rounded-lg p-4">
      <div className="mb-4 min-w-0">
        <h4 className="text-lg font-semibold text-purple-800">Estadísticas set a set</h4>
        <p className="text-sm text-purple-700">Detalle de cada set del partido</p>
      </div>
      {sets.length > 0 ? (
        <div className="space-y-3">
          {sets.map((set) => {
            const isExpanded = Boolean(setsExpandidos[set._id]);

            return (
              <div key={set._id} className="bg-white rounded border">
                <div
                  className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2 sm:gap-4 p-3 cursor-pointer hover:bg-slate-50 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500/40"
                  {...accionable(() => setSetsExpandidos((prev) => ({ ...prev, [set._id]: !prev[set._id] })))}
                  aria-expanded={isExpanded}
                >
                  <div className="flex flex-wrap items-center gap-2">
                    <svg
                      aria-hidden="true"
                      className={`w-5 h-5 text-slate-500 transition-transform ${isExpanded ? 'rotate-90' : ''}`}
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                    </svg>
                    <span className="font-medium text-lg">Set {set.numeroSet}</span>
                    <span className="text-sm text-slate-600">
                      Estado: <span className="font-medium">{etiquetaEstadoSet(set.estadoSet)}</span>
                    </span>
                    <span className="text-sm text-slate-600">
                      Ganador: <span className="font-medium">{etiquetaGanador(set.ganadorSet)}</span>
                    </span>
                  </div>
                </div>

                {isExpanded && (
                  <div className="border-t px-3 pb-3 space-y-3">
                    <GraficoEstadisticasSet setId={set._id} />
                  </div>
                )}
              </div>
            );
          })}
        </div>
      ) : (
        <p className="text-slate-600">Todavía no hay sets registrados para este partido.</p>
      )}
    </div>
  );
};
