import { useEffect, useMemo, useState } from 'react';
import EntrenamientoRespuestaCard from '../components/EntrenamientoRespuestaCard';
import { getMisEntrenamientos, type MiEntrenamiento } from '../services/entrenamientoService';
import { useEquipo, TODOS_LOS_EQUIPOS } from '../../../app/providers/EquipoContext';
import { Select } from '../../../shared/components/ui';

// Ventana de "pasados" que se muestra por defecto. Lo viejo queda detrás de "Ver todos".
const DIAS_PASADOS_VISIBLES = 30;
const MS_POR_DIA = 24 * 60 * 60 * 1000;

const EntrenamientosPage = () => {
  const { equipos, equipoSeleccionado, modoTodos, seleccionarEquipo, seleccionarTodos } = useEquipo();
  const [items, setItems] = useState<MiEntrenamiento[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [verHistorial, setVerHistorial] = useState(false);

  useEffect(() => {
    getMisEntrenamientos()
      .then(setItems)
      .catch((e) => setError(e?.message || 'No pudimos cargar tus entrenamientos'))
      .finally(() => setLoading(false));
  }, []);

  // Filtro en cliente por equipo: el DTO trae `equipo`. Misma regla que PartidosPage.
  const delEquipo = useMemo(
    () =>
      modoTodos || !equipoSeleccionado
        ? items
        : items.filter((e) => e.equipo?._id === equipoSeleccionado.id),
    [items, modoTodos, equipoSeleccionado],
  );

  const { proximos, pasadosRecientes, pasadosAntiguos } = useMemo(() => {
    const ahora = Date.now();
    const limite = ahora - DIAS_PASADOS_VISIBLES * MS_POR_DIA;
    const prox = delEquipo.filter((e) => new Date(e.fecha).getTime() >= ahora);
    const pasados = delEquipo
      .filter((e) => new Date(e.fecha).getTime() < ahora)
      .sort((a, b) => new Date(b.fecha).getTime() - new Date(a.fecha).getTime());
    return {
      proximos: prox,
      pasadosRecientes: pasados.filter((e) => new Date(e.fecha).getTime() >= limite),
      pasadosAntiguos: pasados.filter((e) => new Date(e.fecha).getTime() < limite),
    };
  }, [delEquipo]);

  // Por defecto: sólo los últimos 30 días. "Ver todos" muestra también los anteriores.
  const pasadosVisibles = verHistorial ? [...pasadosRecientes, ...pasadosAntiguos] : pasadosRecientes;

  const handleCambiarEquipo = (valor: string) => {
    if (valor === TODOS_LOS_EQUIPOS) {
      seleccionarTodos();
      return;
    }
    seleccionarEquipo(valor);
  };

  return (
    <div className="space-y-8">
      <header className="flex flex-col gap-3">
        <h1 className="text-2xl font-semibold text-slate-900">Entrenamientos</h1>
        <p className="text-sm text-slate-500">Avisale a tu DT si vas, y mirá cómo te marcaron la asistencia.</p>
        {equipos.length >= 2 ? (
          <Select
            id="entrenamientos-equipo"
            label="Equipo"
            value={modoTodos ? TODOS_LOS_EQUIPOS : equipoSeleccionado?.id ?? ''}
            onChange={(e) => handleCambiarEquipo(e.target.value)}
            options={[
              { value: TODOS_LOS_EQUIPOS, label: 'Todos mis equipos' },
              ...equipos.map((eq) => ({ value: eq.id, label: eq.nombre })),
            ]}
          />
        ) : null}
      </header>
      {loading ? (
        <div className="space-y-3">
          {Array.from({ length: 2 }).map((_, i) => (
            <div key={i} className="h-36 animate-pulse rounded-2xl bg-slate-200" />
          ))}
        </div>
      ) : error ? (
        <p role="alert" className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </p>
      ) : (
        <>
          <section className="space-y-3">
            <h2 className="text-lg font-semibold text-slate-900">Próximos</h2>
            {proximos.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-slate-200 bg-white px-6 py-8 text-center text-sm text-slate-500">
                Tu equipo no tiene entrenamientos programados.
              </div>
            ) : (
              proximos.map((e) => <EntrenamientoRespuestaCard key={e._id} entrenamiento={e} />)
            )}
          </section>

          {pasadosAntiguos.length + pasadosRecientes.length > 0 && (
            <section className="space-y-3">
              <header className="flex items-center justify-between gap-3">
                <h2 className="text-lg font-semibold text-slate-900">
                  {verHistorial ? 'Pasados' : `Últimos ${DIAS_PASADOS_VISIBLES} días`}
                </h2>
                {pasadosAntiguos.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setVerHistorial((v) => !v)}
                    className="text-sm font-medium text-brand-600 hover:text-brand-700"
                  >
                    {verHistorial ? 'Ver sólo los últimos 30 días' : `Ver todos (${pasadosAntiguos.length} anteriores)`}
                  </button>
                )}
              </header>
              {pasadosVisibles.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-slate-200 bg-white px-6 py-8 text-center text-sm text-slate-500">
                  No hubo entrenamientos en los últimos 30 días.
                </div>
              ) : (
                pasadosVisibles.map((e) => <EntrenamientoRespuestaCard key={e._id} entrenamiento={e} />)
              )}
            </section>
          )}
        </>
      )}
    </div>
  );
};

export default EntrenamientosPage;
