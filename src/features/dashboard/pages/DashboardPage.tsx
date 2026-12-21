import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useJugador } from '../../../app/providers/JugadorContext';
import SinJugadorCTAs from '../../mi-jugador/components/SinJugadorCTAs';
import { getEquiposDelJugador } from '../../jugadores/services/jugadorEquipoService';
import { useEquipo } from '../../../app/providers/EquipoContext';
import { getPartidos, type PartidoMapeado } from '../../partidos/services/partidoService';
import { getResumenEstadisticasJugador } from '../../estadisticas/services/estadisticasService';
import { formatNumber } from '../../../shared/utils/formatNumber';
import PartidoCard from '../../../shared/components/PartidoCard/PartidoCard';
import EstadisticaCard from '../../../shared/components/EstadisticaCard';
import { ShieldCheckIcon, ChartBarIcon, ArrowTrendingUpIcon } from '@heroicons/react/24/outline';
import EntrenamientoRespuestaCard from '../../entrenamientos/components/EntrenamientoRespuestaCard';
import { getMisEntrenamientos, type MiEntrenamiento } from '../../entrenamientos/services/entrenamientoService';

const DashboardPage = () => {
  const { jugadorSeleccionado, jugadores, loading: loadingJugador } = useJugador();
  const { equipos, equipoSeleccionado } = useEquipo();
  // Próximos partidos por equipo: el selector decide cuál se muestra en la tarjeta.
  const [futurosPorEquipo, setFuturosPorEquipo] = useState<Record<string, PartidoMapeado[]>>({});
  const [resumen, setResumen] = useState<any | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(false);
  const [partidosFallidos, setPartidosFallidos] = useState(0);
  const [proximoEntrenamiento, setProximoEntrenamiento] = useState<MiEntrenamiento | null>(null);
  // Cada carga toma un número; si llega otra (cambio de jugador o reintento) la vieja se descarta.
  const cargaActual = useRef(0);

  // Independiente del jugador seleccionado: los entrenamientos son de la persona logueada.
  useEffect(() => {
    getMisEntrenamientos()
      .then((lista) => {
        const futuros = lista.filter((e) => e.estado !== 'cancelado' && new Date(e.fecha).getTime() >= Date.now());
        // Primero el que todavía no respondiste: es el que pide una acción.
        setProximoEntrenamiento(futuros.find((e) => e.respuesta === 'sin_respuesta') ?? futuros[0] ?? null);
      })
      .catch(() => setProximoEntrenamiento(null));
  }, []);

  const greetingName = useMemo(() => jugadorSeleccionado?.nombre ?? 'jugador', [jugadorSeleccionado]);

  const cargar = useCallback(async () => {
    const jugadorId = jugadorSeleccionado?.id;
    const numero = ++cargaActual.current;
    // Nunca mostrar datos del jugador anterior mientras carga o si falla.
    setResumen(null);
    setFuturosPorEquipo({});
    setError(false);
    setPartidosFallidos(0);
    if (!jugadorId) return;

    setLoading(true);
    try {
      const [equipos, resumenData] = await Promise.all([
        getEquiposDelJugador(jugadorId, { soloVigentes: true }),
        getResumenEstadisticasJugador(jugadorId),
      ]);
      if (numero !== cargaActual.current) return;
      setResumen(resumenData);

      let fallidos = 0;
      const partidosPorEquipo = await Promise.all(
        equipos.map((eq) =>
          getPartidos({ equipoId: eq.id }).catch((): PartidoMapeado[] => {
            fallidos += 1;
            return [];
          }),
        ),
      );
      if (numero !== cargaActual.current) return;
      setPartidosFallidos(fallidos);

      const hoy = new Date();
      hoy.setHours(0, 0, 0, 0);
      const esFuturo = (p: PartidoMapeado) => {
        // fechaISO es el instante real; `fecha` ya viene en hora local (YYYY-MM-DD) y no sirve
        // para parsear con new Date() sin correr el día.
        const fecha = p.fechaISO ? new Date(p.fechaISO) : null;
        if (!fecha || Number.isNaN(fecha.getTime())) return false;
        const fechaSinHora = new Date(fecha);
        fechaSinHora.setHours(0, 0, 0, 0);
        return fechaSinHora.getTime() >= hoy.getTime() && p.estado !== 'cancelado' && p.estado !== 'suspendido';
      };
      const porEquipo: Record<string, PartidoMapeado[]> = {};
      equipos.forEach((eq, indice) => {
        porEquipo[eq.id] = partidosPorEquipo[indice]
          .filter(esFuturo)
          .sort((a, b) => new Date(a.fechaISO).getTime() - new Date(b.fechaISO).getTime());
      });
      setFuturosPorEquipo(porEquipo);
    } catch (err) {
      console.error(err);
      if (numero === cargaActual.current) setError(true);
    } finally {
      if (numero === cargaActual.current) setLoading(false);
    }
  }, [jugadorSeleccionado?.id]);

  useEffect(() => { void cargar(); }, [cargar]);

  // Con un equipo elegido, la tarjeta muestra su próximo partido. En "Todos mis equipos"
  // (equipoSeleccionado null) muestra el más cercano de cualquiera, con el nombre de su equipo.
  const proximoGlobal = Object.entries(futurosPorEquipo)
    .flatMap(([equipoId, lista]) => lista.map((partido) => ({ partido, equipoId })))
    .sort((a, b) => new Date(a.partido.fechaISO).getTime() - new Date(b.partido.fechaISO).getTime())[0] ?? null;
  const proximoPartido = equipoSeleccionado
    ? futurosPorEquipo[equipoSeleccionado.id]?.[0] ?? null
    : proximoGlobal?.partido ?? null;
  const nombreEquipoProximo = equipoSeleccionado
    ? equipoSeleccionado.nombre
    : equipos.find((e) => e.id === proximoGlobal?.equipoId)?.nombre ?? null;

  const cards = useMemo(() => {
    if (!resumen) return [];
    return [
      {
        titulo: 'Partidos jugados',
        valor: formatNumber(resumen.partidosJugados ?? 0),
        icono: <ShieldCheckIcon className="h-6 w-6" />,
        tono: 'emerald' as const,
      },
      {
        titulo: 'Hits',
        valor: formatNumber(resumen.totales?.hits ?? 0),
        icono: <ChartBarIcon className="h-6 w-6" />,
        tono: 'brand' as const,
      },
      {
        titulo: 'Catches',
        valor: formatNumber(resumen.totales?.catches ?? 0),
        icono: <ArrowTrendingUpIcon className="h-6 w-6" />,
        tono: 'amber' as const,
      },
    ];
  }, [resumen]);

  if (loadingJugador) {
    return <p className="text-sm text-slate-500">Cargando jugador…</p>;
  }

  if (!jugadorSeleccionado) {
    return (
      <div className="rounded-2xl border border-dashed border-slate-300 bg-white/70 px-6 py-12 text-center">
        {jugadores.length === 0 ? (
          <SinJugadorCTAs />
        ) : (
          <>
            <h2 className="text-lg font-semibold text-slate-900">Seleccioná un jugador</h2>
            <p className="mt-2 text-sm text-slate-500">
              Elegí un jugador desde el selector superior para ver su panel.
            </p>
          </>
        )}
      </div>
    );
  }

  const reintentarBtn = (
    <button
      type="button"
      onClick={() => void cargar()}
      className="rounded-lg bg-rose-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-rose-800"
    >
      Reintentar
    </button>
  );

  return (
    <div className="space-y-8">
      <header className="flex flex-col gap-2">
        <h1 className="text-2xl font-semibold text-slate-900">Hola, {greetingName}</h1>
        <p className="text-sm text-slate-500">Tus partidos, tus entrenamientos y cómo te viene yendo.</p>
      </header>

      {error ? (
        <section role="alert" className="flex flex-col items-start gap-3 rounded-2xl border border-rose-200 bg-rose-50 px-6 py-6 text-sm text-rose-800">
          <p>No pudimos cargar tu panel. Revisá tu conexión y volvé a intentar.</p>
          {reintentarBtn}
        </section>
      ) : null}

      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold text-slate-900">Próximo partido</h2>
          <Link to="/partidos" className="text-sm font-semibold text-brand-600 hover:text-brand-700">Ver todos →</Link>
        </div>
        {loading ? (
          <div role="status" className="h-32 animate-pulse rounded-2xl bg-slate-200">
            <span className="sr-only">Cargando próximo partido…</span>
          </div>
        ) : proximoPartido ? (
          <div className="space-y-2">
            {nombreEquipoProximo ? (
              <p className="text-sm text-slate-600">
                Equipo: <span className="font-semibold text-slate-800">{nombreEquipoProximo}</span>
              </p>
            ) : null}
            <PartidoCard partido={proximoPartido} variante="proximo" />
          </div>
        ) : !error ? (
          <div className="rounded-2xl border border-dashed border-slate-200 bg-white px-6 py-8 text-center text-sm text-slate-500">
            No hay partidos programados por ahora. Aparecen acá cuando tu equipo tenga uno cargado.
          </div>
        ) : null}
        {partidosFallidos > 0 ? (
          <div role="status" className="flex flex-wrap items-center gap-3 text-sm text-amber-800">
            <span>
              No pudimos cargar los partidos de {partidosFallidos} {partidosFallidos === 1 ? 'equipo' : 'equipos'}. El próximo partido puede estar incompleto.
            </span>
            {reintentarBtn}
          </div>
        ) : null}
      </section>

      {proximoEntrenamiento ? (
        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold text-slate-900">Próximo entrenamiento</h2>
            <Link to="/entrenamientos" className="text-sm font-semibold text-brand-600 hover:text-brand-700">Ver todos →</Link>
          </div>
          <EntrenamientoRespuestaCard entrenamiento={proximoEntrenamiento} />
        </section>
      ) : !loading ? (
        // Antes, sin entrenamientos el bloque desaparecía sin explicar nada.
        <section className="rounded-2xl border border-dashed border-slate-200 bg-white px-6 py-6 text-sm text-slate-500">
          <p className="font-semibold text-slate-700">No tenés entrenamientos convocados</p>
          <p className="mt-1">Los crea tu DT. Si tu equipo entrena y no ves nada, pedile que te sume al plantel.</p>
        </section>
      ) : null}

      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold text-slate-900">Resumen rápido</h2>
          <Link to="/estadisticas" className="text-sm font-semibold text-brand-600 hover:text-brand-700">Ver estadísticas →</Link>
        </div>
        {loading ? (
          <div role="status" className="grid gap-4 md:grid-cols-3">
            <span className="sr-only">Cargando resumen…</span>
            {Array.from({ length: 3 }).map((_, i) => (
              <div key={i} aria-hidden="true" className="h-28 animate-pulse rounded-2xl bg-slate-200" />
            ))}
          </div>
        ) : cards.length > 0 ? (
          <div className="grid gap-4 md:grid-cols-3">
            {cards.map((card) => (
              <EstadisticaCard key={card.titulo} {...card} />
            ))}
          </div>
        ) : !error ? (
          <div className="rounded-2xl border border-dashed border-slate-200 bg-white px-6 py-8 text-center text-sm text-slate-500">
            Todavía no hay estadísticas tuyas. Se cargan desde las planillas de los partidos que jugás.
          </div>
        ) : null}
      </section>
    </div>
  );
};

export default DashboardPage;
