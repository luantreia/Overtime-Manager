import { useJugador } from '../providers/JugadorContext';
import PlayerSelector from '../../features/jugadores/components/PlayerSelector';
import TeamSelector from '../../features/equipo/components/TeamSelector';

/**
 * Contexto fijo de la app: qué jugador y qué equipo se están mirando. Va en el encabezado de todas
 * las pantallas, así partidos, entrenamientos y equipo no repiten su propio selector.
 * Sin jugadores sólo se ofrece el camino para conseguir uno (no hay equipo que elegir).
 *
 * `compacto` es la versión de una sola fila para el móvil: jugador y equipo lado a lado, con
 * controles de 44 px. En escritorio va en la fila de contexto del header, con las etiquetas visibles.
 */
export default function ContextoJugador({ compacto = false }: { compacto?: boolean }) {
  const { jugadores } = useJugador();

  if (compacto) {
    return (
      <div role="group" aria-label="Jugador y equipo activos" className="flex min-w-0 flex-1 items-center gap-2">
        <div className="min-w-0 flex-1">
          <PlayerSelector compacto />
        </div>
        {jugadores.length > 0 ? <TeamSelector compacto /> : null}
      </div>
    );
  }

  return (
    <div role="group" aria-label="Jugador y equipo activos" className="flex min-w-0 flex-wrap items-center gap-x-6 gap-y-2">
      <PlayerSelector />
      {jugadores.length > 0 ? <TeamSelector /> : null}
    </div>
  );
}
