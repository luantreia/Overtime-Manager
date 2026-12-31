import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { fechaDePartido } from '../../../shared/utils/fechaPartido';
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
import EventoLodCard from '../../lod/components/EventoLodCard';
import { useLodJugador } from '../../lod/hooks/useLodJugador';
import { eventosLod, proximosLod, recientesLod } from '../../lod/utils/lodJugador';
import { ShieldCheckIcon, ChartBarIcon, ArrowTrendingUpIcon, TrophyIcon } from '@heroicons/react/24/outline';
import MisConvocatorias from '../../convocatorias/MisConvocatorias';
import EntrenamientoRespuestaCard from '../../entrenamientos/components/EntrenamientoRespuestaCard';
import { admiteRespuesta, getMisEntrenamientos, type MiEntrenamiento } from '../../entrenamientos/services/entrenamientoService';
import CalendarioSection from '../components/CalendarioSection';
import { usePendientesDelJugador } from '../../../app/hooks/usePendientesDelJugador';

const momento = (p: PartidoMapeado) => fechaDePartido(p.fechaISO)?.getTime() ?? 0;

/** Inicio junta todo lo del jugador (equipos y LoD). No depende del selector de la barra. */
const DashboardPage = () => {
  const { jugadorSeleccionado, jugadores, loading: loadingJugador } = useJugador();
  const { equipos } = useEquipo();
  const lod = useLodJugador(jugadorSeleccionado?.id);
  const deLod = useMemo(() => eventosLod(lod.datos), [lod.datos]);
  // Próximos partidos por equipo: se muestra el más cercano, con el nombre de su equipo.
  const [futurosPorEquipo, setFuturosPorEquipo] = useState<Record<string, PartidoMapeado[]>>({});
  const [resumen, setResumen] = useState<any | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(false);
  const [partidosFallidos, setPartidosFallidos] = useState(0);
  const [entrenamientos, setEntrenamientos] = useState<MiEntrenamiento[]>([]);
  const [partidosPorEquipo, setPartidosPorEquipo] = useState<Record<string, PartidoMapeado[]>>({});
  const [ultimosPorEquipo, setUltimosPorEquipo] = useState<Record<string, PartidoMapeado[]>>({});
  // Solicitudes por resolver: mismo conteo que el badge de Notificaciones (contarPendientesBandeja).
  const pendientesBandeja = usePendientesDelJugador();
  // Cada carga toma un número; si llega otra (cambio de jugador o reintento) la vieja se descarta.
  const cargaActual = useRef(0);

  // Independiente del jugador seleccionado: los entrenamientos son de la persona logueada.
  useEffect(() => {
    getMisEntrenamientos()
      .then(setEntrenamientos)
      .catch(() => setEntrenamientos([]));
  }, []);

  const futurosEntrenamientos = useMemo(
    () =>
      entrenamientos
        .filter((e) => e.estado !== 'cancelado' && new Date(e.fecha).getTime() >= Date.now())
        .sort((a, b) => new Date(a.fecha).getTime() - new Date(b.fecha).getTime()),
    [entrenamientos],
  );
  const anotarRespuesta = (id: string, respuesta: MiEntrenamiento['respuesta']) =>
    setEntrenamientos((prev) => prev.map((e) => (e._id === id ? { ...e, respuesta } : e)));

  const greetingName = useMemo(() => jugadorSeleccionado?.nombre ?? 'jugador', [jugadorSeleccionado]);

  const cargar = useCallback(async () => {
    const jugadorId = jugadorSeleccionado?.id;
    const numero = ++cargaActual.current;
    // Nunca mostrar datos del jugador anterior mientras carga o si falla.
    setResumen(null);
    setFuturosPorEquipo({});
    setUltimosPorEquipo({});
    setPartidosPorEquipo({});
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
      const listas = await Promise.all(
        equipos.map((eq) =>
          getPartidos({ equipoId: eq.id }).catch((): PartidoMapeado[] => {
            fallidos += 1;
            return [];
          }),
        ),
      );
      if (numero !== cargaActual.current) return;
      setPartidosFallidos(fallidos);
      setPartidosPorEquipo(Object.fromEntries(equipos.map((eq, indice) => [eq.id, listas[indice]])));

      const hoy = new Date();
      hoy.setHours(0, 0, 0, 0);
      const esFuturo = (p: PartidoMapeado) => {
        // fechaISO es el instante real; `fecha` ya viene en hora local (YYYY-MM-DD) y no sirve
        // para parsear con new Date() sin correr el día.
        const fecha = fechaDePartido(p.fechaISO);
        if (!fecha || p.fechaAConfirmar) return false;
        const fechaSinHora = new Date(fecha);
        fechaSinHora.setHours(0, 0, 0, 0);
        if (p.estado === 'finalizado' || p.estado === 'cancelado' || p.estado === 'suspendido') return false;
        // Un programado de hace días (no se jugó o no se cargó) taparía al próximo de verdad.
        if (p.estado === 'en_juego') return true;
        return fechaSinHora.getTime() >= hoy.getTime();
      };
      const porEquipo: Record<string, PartidoMapeado[]> = {};
      equipos.forEach((eq, indice) => {
        porEquipo[eq.id] = listas[indice]
          .filter(esFuturo)
          .sort((a, b) => momento(a) - momento(b));
      });
      setFuturosPorEquipo(porEquipo);

      // Último resultado: partidos finalizados del equipo, más reciente primero.
      const ultimos: Record<string, PartidoMapeado[]> = {};
      equipos.forEach((eq, indice) => {
        ultimos[eq.id] = listas[indice]
          .filter((p) => {
            return p.estado === 'finalizado' && fechaDePartido(p.fechaISO) !== null;
          })
          .sort((a, b) => momento(b) - momento(a));
      });
      setUltimosPorEquipo(ultimos);
    } catch (err) {
      console.error(err);
      if (numero === cargaActual.current) setError(true);
    } finally {
      if (numero === cargaActual.current) setLoading(false);
    }
  }, [jugadorSeleccionado?.id]);

  useEffect(() => { void cargar(); }, [cargar]);

  const proximoGlobal = Object.entries(futurosPorEquipo)
    .flatMap(([equipoId, lista]) => lista.map((partido) => ({ partido, equipoId })))
    .sort((a, b) => momento(a.partido) - momento(b.partido))[0] ?? null;
  const proximoLod = proximosLod(deLod)[0] ?? null;
  const ganaLod = proximoLod && (!proximoGlobal || proximoLod.momento.getTime() < momento(proximoGlobal.partido));
  const proximoPartido = ganaLod ? null : proximoGlobal?.partido ?? null;
  const nombreEquipoProximo = equipos.find((e) => e.id === proximoGlobal?.equipoId)?.nombre ?? null;

  // Entrenamientos: el próximo sin responder es el que pide una acción; la franja cuenta todos.
  // Con horarios fijos hay un mes agendado: sólo se piden las respuestas de los próximos 7 días.
  const enUnaSemana = Date.now() + 7 * 24 * 60 * 60 * 1000;
  const sinResponder = futurosEntrenamientos.filter(
    (e) => admiteRespuesta(e) && e.respuesta === 'sin_respuesta' && new Date(e.fecha).getTime() <= enUnaSemana,
  );
  const proximoSinResponder = sinResponder[0] ?? null;
  // Si ya se pregunta arriba, en «Pendiente», no se repite.
  const proximoEntrenamiento = futurosEntrenamientos[0] ?? null;
  const mostrarProximo = proximoEntrenamiento && proximoEntrenamiento._id !== proximoSinResponder?._id;

  // Último resultado: el finalizado más reciente, de cualquier equipo o de LoD.
  const ultimoGlobal = Object.entries(ultimosPorEquipo)
    .flatMap(([equipoId, lista]) => lista.map((partido) => ({ partido, equipoId })))
    .sort((a, b) => momento(b.partido) - momento(a.partido))[0] ?? null;
  const ultimoLod = recientesLod(deLod).find((e) => e.marcador) ?? null;
  const ultimoEsLod = ultimoLod && (!ultimoGlobal || ultimoLod.momento.getTime() > momento(ultimoGlobal.partido));
  const ultimoResultado = ultimoEsLod ? null : ultimoGlobal?.partido ?? null;
  const cargandoPartidos = loading || lod.cargando;

  // El global que más jugó: viene ordenado así del backend.
  const rankingGlobal = lod.datos?.rankings.find((r) => !r.competencia) ?? null;
  const cards = useMemo(() => {
    if (!resumen) return [];
    return [
      ...(rankingGlobal
        ? [{
            titulo: `Rating LoD ${rankingGlobal.modalidad ?? ''}`.trim(),
            valor: formatNumber(Math.round(rankingGlobal.rating)),
            icono: <TrophyIcon className="h-6 w-6" />,
            tono: 'slate' as const,
          }]
        : []),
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
  }, [resumen, rankingGlobal]);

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
      className="rounded-lg bg-rose-700 inline-flex min-h-11 items-center px-4 text-sm font-semibold text-white hover:bg-rose-800"
    >
      Reintentar
    </button>
  );

  return (
    <div className="space-y-8">
      <MisConvocatorias soloPendientes />
      {sinResponder.length > 0 || pendientesBandeja > 0 ? (
        <section aria-label="Pendientes" className="space-y-2 rounded-2xl border border-amber-200 bg-amber-50 px-5 py-4 text-sm text-amber-900">
          <p className="font-semibold">Pendiente</p>
          {sinResponder.length > 0 && proximoSinResponder ? (
            // Voy / No voy desde el inicio, sin navegar. Si hay más de uno, el enlace lleva al listado.
            <div className="space-y-2">
              <p>
                {sinResponder.length === 1
                  ? 'Tenés 1 entrenamiento sin responder'
                  : `Tenés ${sinResponder.length} entrenamientos sin responder`}
              </p>
              <div className="rounded-xl border border-amber-200 bg-white p-3 text-slate-900">
                <EntrenamientoRespuestaCard entrenamiento={proximoSinResponder} variante="compacta" onCambio={anotarRespuesta} />
              </div>
              {sinResponder.length > 1 ? (
                <Link to="/entrenamientos" className="inline-flex min-h-11 items-center font-semibold text-amber-900 underline">
                  Ver todos los entrenamientos
                </Link>
              ) : null}
            </div>
          ) : null}
          {pendientesBandeja > 0 ? (
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p>{pendientesBandeja === 1 ? '1 solicitud para resolver' : `${pendientesBandeja} solicitudes para resolver`}</p>
              <Link to="/notificaciones" className="inline-flex min-h-11 items-center rounded-lg border border-amber-300 bg-white px-4 text-sm font-semibold text-amber-900 hover:bg-amber-100">
                Ver solicitudes
              </Link>
            </div>
          ) : null}
        </section>
      ) : null}

      <header className="flex flex-col gap-2">
        <h1 className="text-2xl font-semibold text-slate-900">Hola, {greetingName}</h1>
        <p className="text-sm text-slate-500">Todo lo tuyo junto: tus equipos y LoD.</p>
      </header>

      {error ? (
        <section role="alert" className="flex flex-col items-start gap-3 rounded-2xl border border-rose-200 bg-rose-50 px-6 py-6 text-sm text-rose-800">
          <p>No pudimos cargar tu panel. Revisá tu conexión y volvé a intentar.</p>
          {reintentarBtn}
        </section>
      ) : null}

      <CalendarioSection
        entrenamientos={entrenamientos}
        partidosPorEquipo={partidosPorEquipo}
        lod={deLod}
        cargando={cargandoPartidos}
        onRespuesta={anotarRespuesta}
      />

      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold text-slate-900">Próximo partido</h2>
          <Link to="/partidos" className="text-sm font-semibold text-brand-600 hover:text-brand-700">Ver todos →</Link>
        </div>
        {cargandoPartidos ? (
          <div role="status" className="h-32 animate-pulse rounded-2xl bg-slate-200">
            <span className="sr-only">Cargando próximo partido…</span>
          </div>
        ) : ganaLod ? (
          <EventoLodCard evento={proximoLod} />
        ) : proximoPartido ? (
          <div className="space-y-2">
            {nombreEquipoProximo ? (
              <p className="text-sm text-slate-600">
                Equipo: <span className="font-semibold text-slate-800">{nombreEquipoProximo}</span>
              </p>
            ) : null}
            <PartidoCard partido={proximoPartido} variante="proximo" to={`/partidos/${proximoPartido.id}`} />
          </div>
        ) : !error ? (
          <div className="rounded-2xl border border-dashed border-slate-200 bg-white px-6 py-8 text-center text-sm text-slate-500">
            No hay partidos programados por ahora. Aparecen acá cuando tu equipo tenga uno cargado o te anotes en uno de LoD.
          </div>
        ) : null}
        {lod.error ? (
          <div role="status" className="flex flex-wrap items-center gap-3 text-sm text-amber-800">
            <span>No pudimos cargar tus partidos de LoD: puede faltar alguno en tu semana.</span>
            <button type="button" onClick={lod.recargar} className="inline-flex min-h-11 items-center font-semibold underline">Reintentar</button>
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

      {/* Próximo entrenamiento antes que el último resultado: lo que pide una respuesta va primero. */}
      {mostrarProximo ? (
        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold text-slate-900">Próximo entrenamiento</h2>
            <Link to="/entrenamientos" className="inline-flex min-h-11 items-center text-sm font-semibold text-brand-600 hover:text-brand-700">Ver todos →</Link>
          </div>
          <EntrenamientoRespuestaCard entrenamiento={proximoEntrenamiento} onCambio={anotarRespuesta} />
        </section>
      ) : !loading && !proximoEntrenamiento ? (
        // Antes, sin entrenamientos el bloque desaparecía sin explicar nada.
        <section className="rounded-2xl border border-dashed border-slate-200 bg-white px-6 py-6 text-sm text-slate-500">
          <p className="font-semibold text-slate-700">No tenés entrenamientos convocados</p>
          <p className="mt-1">Los crea tu DT. Si tu equipo entrena y no ves nada, pedile que te sume al plantel.</p>
        </section>
      ) : null}

      {(ultimoResultado || ultimoEsLod) && !cargandoPartidos ? (
        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold text-slate-900">Último resultado</h2>
            <Link to="/partidos" className="inline-flex min-h-11 items-center text-sm font-semibold text-brand-600 hover:text-brand-700">Ver partidos →</Link>
          </div>
          {ultimoEsLod ? <EventoLodCard evento={ultimoLod} /> : null}
          {ultimoResultado ? <PartidoCard partido={ultimoResultado} variante="resultado" to={`/partidos/${ultimoResultado.id}`} /> : null}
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
          <div className={`grid gap-4 ${cards.length > 3 ? 'sm:grid-cols-2 lg:grid-cols-4' : 'md:grid-cols-3'}`}>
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
