import EquipoCard from '../../../shared/components/EquipoCard/EquipoCard';
import { useJugador } from '../../../app/providers/JugadorContext';
import { useEquipo } from '../../../app/providers/EquipoContext';
import AvisoModoLod from '../../lod/components/AvisoModoLod';

const EquipoPage = () => {
  const { jugadorSeleccionado } = useJugador();
  const { equipos, equipoSeleccionado, modoTodos, modoLod, loading, error, recargarEquipos } = useEquipo();

  if (!jugadorSeleccionado) {
    return (
      <div className="rounded-2xl border border-dashed border-slate-300 bg-white/70 px-6 py-12 text-center">
        <h1 className="text-xl font-semibold text-slate-900">No hay jugador seleccionado</h1>
        <p className="mt-2 text-sm text-slate-500">Elegí un jugador desde el selector superior para ver sus equipos.</p>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <header className="flex flex-col gap-3">
        <h1 className="text-2xl font-semibold text-slate-900">Equipos del jugador</h1>
        <p className="text-sm text-slate-500">
          Equipos y contratos de {jugadorSeleccionado.nombre}. Para cambiar de equipo, usá la barra de arriba.
        </p>
      </header>

      {loading ? (
        <p className="text-sm text-slate-500">Cargando equipos…</p>
      ) : error ? (
        <div className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-4 text-sm text-rose-700" role="alert">
          <p>No pudimos cargar los equipos.</p>
          <button
            type="button"
            onClick={recargarEquipos}
            className="mt-3 min-h-11 rounded-lg bg-brand-600 px-4 text-sm font-semibold text-white hover:bg-brand-700"
          >
            Reintentar
          </button>
        </div>
      ) : modoLod ? (
        <AvisoModoLod titulo="En LoD no hay plantel fijo" texto="Los equipos se arman en cada partido. Arriba tenés elegido LoD." />
      ) : modoTodos ? (
        <div className="grid gap-6 md:grid-cols-2">
          {equipos.map((equipo) => (
            <EquipoCard key={equipo.id} equipo={equipo} />
          ))}
        </div>
      ) : equipoSeleccionado ? (
        <div className="grid gap-6 md:grid-cols-2">
          <EquipoCard key={equipoSeleccionado.id} equipo={equipoSeleccionado} />
        </div>
      ) : null}
    </div>
  );
};

export default EquipoPage;
