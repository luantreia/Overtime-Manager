import { useMemo } from 'react';
import { useJugador } from '../../../app/providers/JugadorContext';
import { usePageTitle } from '../../../shared/hooks/usePageTitle';
import { useResumenJugador } from '../../estadisticas/hooks/useResumenJugador';
import { unificarPartidos } from '../../estadisticas/utils/misPartidos';
import RankingLod from '../components/RankingLod';

/** Rating, puesto y cuartos de LoD. No depende del equipo elegido en la barra. */
const RankingLodPage = () => {
  usePageTitle('Mi ranking LoD');
  const { jugadorSeleccionado } = useJugador();
  const jugadorId = jugadorSeleccionado?.id ?? '';
  // Los números de cada partido son un detalle: si fallan, el ranking se ve igual.
  const { filas } = useResumenJugador(jugadorId);
  const deLod = useMemo(() => unificarPartidos(filas, []).filter((f) => f.lod), [filas]);

  if (!jugadorSeleccionado) {
    return (
      <div className="rounded-2xl border border-dashed border-slate-300 bg-white/70 px-6 py-12 text-center">
        <h1 className="text-xl font-semibold text-slate-900">Seleccioná un jugador</h1>
        <p className="mt-2 text-sm text-slate-500">Elegí un jugador para ver su ranking.</p>
      </div>
    );
  }
  return <RankingLod key={jugadorId} jugadorId={jugadorId} jugador={jugadorSeleccionado.nombre ?? 'jugador'} filas={deLod} />;
};

export default RankingLodPage;
