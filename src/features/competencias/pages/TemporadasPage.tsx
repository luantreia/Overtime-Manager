import { useEffect, useState } from 'react';
import { useJugador } from '../../../app/providers/JugadorContext';
import { getTemporadasDelJugador } from '../services/temporadasService';
import type { TemporadaJugador } from '../../../types';
import TablaPosicionesFase from '../components/TablaPosicionesFase';
const TemporadasPage = () => {
  const { jugadorSeleccionado } = useJugador();
  const [temporadas, setTemporadas] = useState<TemporadaJugador[]>([]);
  // Arranca en true: si no, el primer render muestra "no participás en ninguna" antes del fetch.
  const [loading, setLoading] = useState(true);
  // Un fallo de carga no es "no participás en ninguna": tiene su propio estado, con Reintentar.
  const [error, setError] = useState(false);
  const [reintento, setReintento] = useState(0);

  useEffect(() => {
    const jugadorId = jugadorSeleccionado?.id;
    if (!jugadorId) {
      setTemporadas([]);
      setError(false);
      return;
    }

    let isCancelled = false;

    const cargar = async () => {
      try {
        setLoading(true);
        setError(false);
        const temporadasDelJugador = await getTemporadasDelJugador(jugadorId);
        if (isCancelled) return;

        // Ordenar temporadas: activas primero, luego terminadas por fecha más reciente.
        // Sobre una copia: no mutar el array que llegó.
        const temporadasOrdenadas = [...temporadasDelJugador].sort((a, b) => {
          const fechaFinA = a.fechaFin ? new Date(a.fechaFin) : null;
          const fechaFinB = b.fechaFin ? new Date(b.fechaFin) : null;

          if (Boolean(a.finalizada) !== Boolean(b.finalizada)) return a.finalizada ? 1 : -1;

          // Ambas sin fecha de fin (activas) - mantener orden relativo
          if (!fechaFinA && !fechaFinB) return 0;

          // A es activa, B terminada - A primero
          if (!fechaFinA && fechaFinB) return -1;

          // B es activa, A terminada - B primero
          if (fechaFinA && !fechaFinB) return 1;

          // Ambas terminadas - más reciente primero
          if (fechaFinA && fechaFinB) {
            return fechaFinB.getTime() - fechaFinA.getTime();
          }

          return 0;
        });

        setTemporadas(temporadasOrdenadas);
      } catch (err) {
        console.error(err);
        if (!isCancelled) {
          setTemporadas([]);
          setError(true);
        }
      } finally {
        if (!isCancelled) setLoading(false);
      }
    };

    void cargar();

    return () => {
      isCancelled = true;
    };
  }, [jugadorSeleccionado?.id, reintento]);

  if (!jugadorSeleccionado) {
    return (
      <div className="rounded-2xl border border-dashed border-slate-300 bg-white/70 px-6 py-12 text-center">
        <h1 className="text-xl font-semibold text-slate-900">Seleccioná un jugador</h1>
        <p className="mt-2 text-sm text-slate-500">
          Elegí un jugador para ver las temporadas de sus equipos.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <header className="flex flex-col gap-2">
        <h1 className="text-2xl font-semibold text-slate-900">Temporadas</h1>
        <p className="text-sm text-slate-500">
          Temporadas que juegan los equipos de {jugadorSeleccionado.nombre}.
        </p>
      </header>

      {loading ? (
        <p className="text-sm text-slate-500">Cargando temporadas…</p>
      ) : error ? (
        <div role="alert" className="flex flex-col items-start gap-3 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-4 text-sm text-rose-800">
          <p>No pudimos cargar tus temporadas. Revisá tu conexión e intentá de nuevo.</p>
          <button
            type="button"
            onClick={() => setReintento((n) => n + 1)}
            className="rounded-lg border border-rose-300 bg-white px-3 py-1.5 text-sm font-semibold text-rose-800 hover:bg-rose-100"
          >
            Reintentar
          </button>
        </div>
      ) : temporadas.length > 0 ? (
        <section className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {temporadas.map((temporada) => {
            const ahora = new Date();
            const fechaFin = temporada.fechaFin ? new Date(temporada.fechaFin) : null;
            const fechaInicio = temporada.fechaInicio ? new Date(temporada.fechaInicio) : null;
            const estaActiva = !temporada.finalizada && (!fechaFin || fechaFin > ahora);
            const estaProxima = estaActiva && fechaInicio && fechaInicio > ahora;

            return (
              // El backend manda el id de la temporada, no el del contrato: si un jugador tiene
              // dos contratos en la misma temporada, el id solo repetiría la key de React.
              <div key={`${temporada.id}-${temporada.equipo.id}-${temporada.rol ?? ''}`} className="min-w-0 rounded-2xl border border-slate-200 bg-white p-6 shadow-card">
                <div className="flex items-center justify-between mb-4">
                  <div className="min-w-0 flex-1">
                    <h3 className="break-words text-lg font-semibold text-slate-900">{temporada.nombre}</h3>
                    <p className="text-sm text-slate-500">{temporada.competencia.nombre}</p>
                  </div>
                  <div className="text-right ml-4">
                    <div className="flex flex-col items-end gap-1">
                      <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                        (temporada.estado === 'aceptado' || temporada.estado === 'activo')
                          ? estaActiva
                            ? 'bg-green-100 text-green-800'
                            : 'bg-blue-100 text-blue-800'
                          : temporada.estado === 'baja'
                          ? 'bg-red-100 text-red-800'
                          : 'bg-slate-100 text-slate-800'
                      }`}>
                        {(temporada.estado === 'aceptado' || temporada.estado === 'activo')
                          ? estaProxima
                            ? 'Próxima'
                            : estaActiva
                            ? 'Activa'
                            : 'Finalizada'
                          : temporada.estado === 'baja'
                          ? 'Baja'
                          : temporada.estado
                        }
                      </span>
                      {temporada.rol && (
                        <p className="text-xs text-slate-500">{temporada.rol}</p>
                      )}
                    </div>
                  </div>
                </div>

                <div className="space-y-2 text-sm text-slate-600">
                  <p><span className="font-medium">Equipo:</span> {temporada.equipo.nombre}</p>
                  <p><span className="font-medium">Modalidad:</span> {temporada.competencia.modalidad}</p>
                  <p><span className="font-medium">Categoría:</span> {temporada.competencia.categoria}</p>
                  {temporada.fechaInicio && temporada.fechaFin && (
                    <p><span className="font-medium">Período:</span> {new Date(temporada.fechaInicio).toLocaleDateString('es-AR')} - {new Date(temporada.fechaFin).toLocaleDateString('es-AR')}</p>
                  )}
                  {temporada.enLista === false && estaActiva && (
                    <p className="text-slate-500">La juega tu equipo. La organización todavía no te anotó en su lista de jugadores.</p>
                  )}
                  {temporada.descripcion && (
                    <p className="mt-3 text-slate-500">{temporada.descripcion}</p>
                  )}
                </div>
              </div>
            );
          })}
        </section>
      ) : (
        <div className="rounded-2xl border border-dashed border-slate-200 bg-white/60 px-4 py-6 text-center text-sm text-slate-500">
          Tus equipos todavía no están anotados en ninguna temporada.
        </div>
      )}

      {!loading && !error && temporadas.length > 0 && (
        <section aria-labelledby="titulo-tablas" className="space-y-4">
          <h2 id="titulo-tablas" className="text-lg font-semibold text-slate-900">Dónde está tu equipo</h2>
          {temporadas.map((temporada) =>
            temporada.id && temporada.equipo?.id ? (
              <TablaPosicionesFase
                key={`tabla-${temporada.id}-${temporada.equipo.id}`}
                temporadaId={temporada.id}
                equipoId={temporada.equipo.id}
                temporadaNombre={temporada.nombre ?? 'Temporada'}
              />
            ) : null,
          )}
        </section>
      )}
    </div>
  );
};

export default TemporadasPage;
