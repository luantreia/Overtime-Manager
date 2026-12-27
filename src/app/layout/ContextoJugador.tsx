import { useJugador } from '../providers/JugadorContext';
import PlayerSelector from '../../features/jugadores/components/PlayerSelector';
import TeamSelector from '../../features/equipo/components/TeamSelector';

/**
 * Contexto fijo de la app: qué jugador y qué equipo se están mirando. Va en la barra superior de
 * todas las pantallas, así partidos, entrenamientos y equipo no repiten su propio selector.
 * Sin jugadores sólo se ofrece el camino para conseguir uno (no hay equipo que elegir).
 */
export default function ContextoJugador() {
  const { jugadores } = useJugador();

  return (
    <div role="group" aria-label="Jugador y equipo activos" className="flex min-w-0 flex-1 items-center gap-2 lg:max-w-md lg:justify-end">
      <div className="min-w-0 flex-1 lg:text-right">
        <PlayerSelector compacto />
      </div>
      {jugadores.length > 0 ? <TeamSelector compacto /> : null}
    </div>
  );
}
