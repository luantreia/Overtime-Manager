import { useCallback, useEffect, useState } from 'react';
import { fechaDePartido } from '../../../shared/utils/fechaPartido';
import PartidoCard from '../../../shared/components/PartidoCard/PartidoCard';
import { useJugador } from '../../../app/providers/JugadorContext';
import { useEquipo } from '../../../app/providers/EquipoContext';
import { getPartidos, type PartidoMapeado } from '../services/partidoService';
import PartidosLod from '../components/PartidosLod';
import MisConvocatorias from '../../convocatorias/MisConvocatorias';
import { useToast } from '../../../shared/components/Toast/ToastProvider';

// Inicio del día de hoy en hora local, para comparar con el instante real de cada partido.
const inicioDeHoy = (): Date => {
  const hoy = new Date();
  hoy.setHours(0, 0, 0, 0);
  return hoy;
};

const inicioDelDia = (fecha: Date): Date => {
  const copia = new Date(fecha);
  copia.setHours(0, 0, 0, 0);
  return copia;
};

const PartidosPage = () => {
  const { jugadorSeleccionado } = useJugador();
  const {
    equipos,
    equipoSeleccionado,
    modoTodos,
    modoLod,
    loading: cargandoEquipos,
    error: errorEquipos,
    recargarEquipos,
  } = useEquipo();
  const { addToast } = useToast();
  const [proximos, setProximos] = useState<PartidoMapeado[]>([]);
  const [recientes, setRecientes] = useState<PartidoMapeado[]>([]);
  const [loading, setLoading] = useState(false);
  const [errorCarga, setErrorCarga] = useState<string | null>(null);
  const [mostrarTodosRecientes, setMostrarTodosRecientes] = useState(false);
  const recientesVisibles = recientes.slice(0, mostrarTodosRecientes ? 10 : 3);

  // En modoTodos el contexto no tiene equipoSeleccionado: se consultan todos los equipos.
  const jugadorId = jugadorSeleccionado?.id;
  const idsConsulta = modoTodos
    ? equipos.map((e) => e.id)
    : equipoSeleccionado
      ? [equipoSeleccionado.id]
      : [];
  // Clave estable para el effect (evita refetch por cambios de referencia del array).
  const claveConsulta = idsConsulta.join(',');

  const refreshPartidos = useCallback(async () => {
    const ids = claveConsulta ? claveConsulta.split(',') : [];
    try {
      setLoading(true);
      setErrorCarga(null);

      const listas = await Promise.all(ids.map((equipoId) => getPartidos({ equipoId })));

      // Un partido puede aparecer en dos equipos del jugador: se muestra una sola vez.
      const partidosMap = new Map<string, PartidoMapeado>();
      listas.flat().forEach((p) => {
        if (!partidosMap.has(p.id)) partidosMap.set(p.id, p);
      });

      const hoy = inicioDeHoy();
      const futuros: PartidoMapeado[] = [];
      const pasados: PartidoMapeado[] = [];

      partidosMap.forEach((partido) => {
        // El estado manda: un partido cerrado nunca aparece en próximos, sin importar la fecha.
        if (partido.estado === 'finalizado' || partido.estado === 'cancelado' || partido.estado === 'suspendido') {
          pasados.push(partido);
          return;
        }
        if (partido.estado === 'programado' || partido.estado === 'en_juego') {
          futuros.push(partido);
          return;
        }
        const instante = fechaDePartido(partido.fechaISO);
        // Estado desconocido y fecha inválida: se muestra en próximos para no esconderlo.
        if (!instante) {
          futuros.push(partido);
          return;
        }
        if (inicioDelDia(instante).getTime() >= hoy.getTime()) {
          futuros.push(partido);
        } else {
          pasados.push(partido);
        }
      });

      const tiempo = (p: PartidoMapeado) => fechaDePartido(p.fechaISO)?.getTime() ?? 0;
      futuros.sort((a, b) => tiempo(a) - tiempo(b));
      pasados.sort((a, b) => tiempo(b) - tiempo(a));

      setProximos(futuros);
      setRecientes(pasados);
    } catch (error) {
      console.error(error);
      setProximos([]);
      setRecientes([]);
      setErrorCarga('No pudimos cargar los partidos del jugador.');
      addToast({ type: 'error', title: 'Error', message: 'No pudimos cargar los partidos del jugador.' });
    } finally {
      setLoading(false);
    }
  }, [claveConsulta, addToast]);

  useEffect(() => {
    if (!jugadorId) {
      setProximos([]);
      setRecientes([]);
      setErrorCarga(null);
      return;
    }
    // Mientras cambian los equipos del jugador no mostramos partidos de la consulta anterior.
    if (cargandoEquipos) {
      setProximos([]);
      setRecientes([]);
      return;
    }
    void refreshPartidos();
  }, [jugadorId, cargandoEquipos, refreshPartidos]);

  if (!jugadorSeleccionado) {
    return (
      <div className="rounded-2xl border border-dashed border-slate-300 bg-white/70 px-6 py-12 text-center">
        <h1 className="text-xl font-semibold text-slate-900">Seleccioná un jugador</h1>
        <p className="mt-2 text-sm text-slate-500">
          Elegí un jugador para revisar sus partidos.
        </p>
      </div>
    );
  }

  const estadoVacio = (texto: string) => (
    <p className="rounded-xl border border-dashed border-slate-200 px-4 py-6 text-sm text-slate-500">{texto}</p>
  );

  const estadoError = (
    <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-6 text-sm text-rose-700" role="alert">
      <p>{errorCarga}</p>
      <button
        type="button"
        onClick={() => void refreshPartidos()}
        className="mt-3 rounded-lg bg-brand-600 inline-flex min-h-11 items-center px-4 text-sm font-semibold text-white hover:bg-brand-700"
      >
        Reintentar
      </button>
    </div>
  );

  const sinEquipos = !cargandoEquipos && !errorEquipos && equipos.length === 0;

  const contenidoListas = errorEquipos ? (
    <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-6 text-sm text-rose-700" role="alert">
      <p>No pudimos cargar los equipos del jugador.</p>
      <button
        type="button"
        onClick={recargarEquipos}
        className="mt-3 rounded-lg bg-brand-600 inline-flex min-h-11 items-center px-4 text-sm font-semibold text-white hover:bg-brand-700"
      >
        Reintentar
      </button>
    </div>
  ) : sinEquipos ? (
    estadoVacio('Este jugador todavía no está en ningún equipo. Pedile a tu DT que te agregue al plantel.')
  ) : (
    <section className="grid grid-cols-1 gap-6 lg:grid-cols-2">
      <div className="min-w-0 space-y-3">
        <header className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
          <h2 className="min-w-0 text-lg font-semibold text-slate-900">Próximos partidos</h2>
          <span className="shrink-0 text-xs uppercase tracking-wide text-muted">En agenda</span>
        </header>
        {loading || cargandoEquipos ? (
          <div className="space-y-2">
            {Array.from({ length: 2 }).map((_, index) => (
              <div key={index} className="h-[72px] animate-pulse rounded-xl bg-slate-200" />
            ))}
          </div>
        ) : errorCarga ? (
          estadoError
        ) : proximos.length ? (
          <div className="space-y-2">
            {proximos.map((partido) => (
              <PartidoCard key={partido.id} partido={partido} to={`/partidos/${partido.id}`} compacta />
            ))}
          </div>
        ) : (
          estadoVacio('No hay partidos pendientes.')
        )}
      </div>

      <div className="min-w-0 space-y-3">
        <header className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
          <h2 className="min-w-0 text-lg font-semibold text-slate-900">Resultados recientes</h2>
          <span className="shrink-0 text-xs uppercase tracking-wide text-muted">
            {mostrarTodosRecientes ? 'Hasta 10' : 'Últimos 3'}
          </span>
        </header>
        {loading || cargandoEquipos ? (
          <div className="space-y-2">
            {Array.from({ length: 2 }).map((_, index) => (
              <div key={index} className="h-[72px] animate-pulse rounded-xl bg-slate-200" />
            ))}
          </div>
        ) : errorCarga ? (
          estadoError
        ) : recientes.length ? (
          <div className="space-y-2">
            {recientesVisibles.map((partido) => (
              <PartidoCard key={partido.id} partido={partido} to={`/partidos/${partido.id}`} variante="resultado" compacta />
            ))}
            {recientes.length > 3 && (
              <button
                type="button"
                onClick={() => setMostrarTodosRecientes((v) => !v)}
                aria-expanded={mostrarTodosRecientes}
                className="flex min-h-11 w-full items-center justify-center rounded-xl border border-slate-200 bg-white px-4 text-sm font-semibold text-brand-700 transition hover:bg-slate-50"
              >
                {mostrarTodosRecientes ? 'Ver menos' : `Ver todos (${Math.min(recientes.length, 10)})`}
              </button>
            )}
          </div>
        ) : (
          estadoVacio('No hay resultados registrados.')
        )}
      </div>
    </section>
  );

  return (
    <div className="space-y-8">
      <header className="flex flex-col gap-3">
        <h1 className="text-2xl font-semibold text-slate-900">Partidos</h1>
        <p className="text-sm text-slate-500">
          Próximos partidos y resultados. Para cambiar de equipo o ver LoD, usá la barra de arriba.
        </p>
      </header>

      {modoLod ? (
        <PartidosLod jugadorId={jugadorSeleccionado.id} />
      ) : (
        <>
          <MisConvocatorias />
          {contenidoListas}
        </>
      )}
    </div>
  );
};

export default PartidosPage;
