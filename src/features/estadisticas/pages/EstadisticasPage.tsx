import { useEffect, useMemo, useState } from 'react';
import { PencilSquareIcon } from '@heroicons/react/24/outline';
import { useJugador } from '../../../app/providers/JugadorContext';
import { useEquipo } from '../../../app/providers/EquipoContext';
import { getResumenEstadisticasJugador } from '../services/estadisticasService';
import ModalSolicitudEstadisticas from '../components/ModalSolicitudEstadisticas';
import EditorMisNumeros from '../components/EditorMisNumeros';
import PartidoEstadisticaCard from '../components/PartidoEstadisticaCard';
import FiltroFuente from '../components/FiltroFuente';
import UltimoPartidoHero from '../components/UltimoPartidoHero';
import EvolucionEstadisticas from '../components/EvolucionEstadisticas';
import EstadisticasLod from '../components/EstadisticasLod';
import SelectFiltro from '../components/SelectFiltro';
import { useMisNumeros } from '../hooks/useMisNumeros';
import {
  agruparPorTorneo,
  anioDe,
  filtrarPorContexto,
  filtrarPorFuente,
  sumarTotales,
  ultimoQueSuma,
  unificarPartidos,
  type Contexto,
  type FilaResumenPartido,
  type FuenteFiltro,
} from '../utils/misPartidos';

/**
 * Estadísticas del jugador en UNA sola superficie: cada partido aparece una vez, con su fuente
 * como etiqueta. El filtro de fuente decide qué se suma: los tiles y el hero se recalculan sobre
 * esas filas. Qué partidos entran lo decide el selector de la barra: un equipo, todos o LoD.
 */
const EstadisticasPage = () => {
  const { jugadorSeleccionado } = useJugador();
  const { equipos, equipoSeleccionado, modoLod, loading: cargandoEquipos } = useEquipo();
  const jugadorId = jugadorSeleccionado?.id ?? '';
  const mis = useMisNumeros(jugadorId);

  const [resumenFilas, setResumenFilas] = useState<FilaResumenPartido[]>([]);
  const [cargandoResumen, setCargandoResumen] = useState(false);
  const [errorResumen, setErrorResumen] = useState(false);
  const [reintento, setReintento] = useState(0);
  const [fuente, setFuente] = useState<FuenteFiltro>('todas');
  const [anio, setAnio] = useState('');
  const [competencia, setCompetencia] = useState('');
  const [temporada, setTemporada] = useState('');
  const [modalAbierto, setModalAbierto] = useState(false);

  useEffect(() => {
    // Al cambiar de jugador (o reintentar) no se muestran datos del anterior.
    setResumenFilas([]);
    setErrorResumen(false);
    if (!jugadorId) return;

    let cancelado = false;
    setCargandoResumen(true);
    getResumenEstadisticasJugador(jugadorId)
      .then((datos) => {
        if (!cancelado) setResumenFilas(datos?.estadisticasPorPartido ?? []);
      })
      .catch((err) => {
        console.error(err);
        if (!cancelado) setErrorResumen(true);
      })
      .finally(() => {
        if (!cancelado) setCargandoResumen(false);
      });
    return () => {
      cancelado = true;
    };
  }, [jugadorId, reintento]);

  const unificadas = useMemo(() => unificarPartidos(resumenFilas, mis.filas), [resumenFilas, mis.filas]);
  const delContexto = useMemo(() => {
    let contexto: Contexto = { tipo: 'todos', ids: equipos.map((e) => e.id) };
    if (modoLod) contexto = { tipo: 'lod' };
    else if (equipoSeleccionado) contexto = { tipo: 'equipo', id: equipoSeleccionado.id };
    return filtrarPorContexto(unificadas, contexto);
  }, [unificadas, modoLod, equipoSeleccionado, equipos]);

  // Cada filtro ofrece sólo lo que queda con los anteriores. Uno que ya no existe (al cambiar de
  // equipo, por ejemplo) cuenta como «Todas», así nunca queda una lista vacía sin explicación.
  const distintos = (valores: (string | null)[]) => [...new Set(valores)].filter((v): v is string => Boolean(v));
  const anios = distintos(delContexto.map(anioDe)).sort().reverse();
  const anioActual = anios.includes(anio) ? anio : '';
  const delAnio = delContexto.filter((f) => !anioActual || anioDe(f) === anioActual);
  const competencias = distintos(delAnio.map((f) => f.competencia)).sort();
  const competenciaActual = competencias.includes(competencia) ? competencia : '';
  const deCompetencia = delAnio.filter((f) => !competenciaActual || f.competencia === competenciaActual);
  const temporadas = competenciaActual ? distintos(deCompetencia.map((f) => f.temporada)) : [];
  const temporadaActual = temporadas.includes(temporada) ? temporada : '';
  const todas = deCompetencia.filter((f) => !temporadaActual || f.temporada === temporadaActual);
  const visibles = filtrarPorFuente(todas, fuente);
  // «Solo tuyo» y «Sin números» no suman: ahí los totales siguen siendo los de todos los partidos.
  const queSuman = fuente === 'propia' || fuente === 'sin_numeros' ? todas : visibles;
  const totales = sumarTotales(queSuman);
  const ultimo = ultimoQueSuma(queSuman);
  const conteo: Record<FuenteFiltro, number> = {
    todas: todas.length,
    oficial: filtrarPorFuente(todas, 'oficial').length,
    planilla: filtrarPorFuente(todas, 'planilla').length,
    propia: filtrarPorFuente(todas, 'propia').length,
    sin_numeros: filtrarPorFuente(todas, 'sin_numeros').length,
  };

  if (!jugadorSeleccionado) {
    return (
      <div className="rounded-2xl border border-dashed border-slate-300 bg-white/70 px-6 py-12 text-center">
        <h1 className="text-xl font-semibold text-slate-900">Seleccioná un jugador</h1>
        <p className="mt-2 text-sm text-slate-500">Elegí un jugador para ver sus estadísticas.</p>
      </div>
    );
  }

  const cargandoLista = cargandoEquipos || (cargandoResumen && todas.length === 0);

  let lista;
  if (cargandoLista) {
    lista = (
      <div role="status" className="space-y-3">
        <span className="sr-only">Cargando partidos…</span>
        {Array.from({ length: 2 }).map((_, i) => (
          <div key={i} aria-hidden="true" className="h-32 animate-pulse rounded-2xl bg-slate-200" />
        ))}
      </div>
    );
  } else if (todas.length === 0) {
    lista = (
      <p className="rounded-2xl border border-dashed border-slate-200 bg-white px-4 py-8 text-center text-sm text-slate-500">
        {equipoSeleccionado ? `Todavía no hay estadísticas tuyas con ${equipoSeleccionado.nombre}.` : 'Todavía no hay estadísticas tuyas.'} Se cargan desde las planillas de los partidos que jugás, o podés cargar tus
        números en un partido.
      </p>
    );
  } else if (visibles.length === 0) {
    lista = (
      <p className="rounded-2xl border border-dashed border-slate-200 bg-white px-4 py-8 text-center text-sm text-slate-500">
        No hay partidos con esa fuente.
      </p>
    );
  } else {
    lista = (
      <div className="space-y-6">
        {agruparPorTorneo(visibles).map(({ titulo, partidos }) => (
          <section key={titulo} aria-label={titulo} className="min-w-0 space-y-2">
            <h3 className="text-sm font-semibold text-slate-700 [overflow-wrap:anywhere]">
              {titulo} <span className="font-normal text-slate-500">({partidos.length})</span>
            </h3>
            <ul className="grid min-w-0 grid-cols-[minmax(0,1fr)] gap-3 md:grid-cols-[repeat(2,minmax(0,1fr))] xl:grid-cols-[repeat(3,minmax(0,1fr))]">
              {partidos.map((fila) => (
                <li key={fila.id} className="min-w-0">
                  <PartidoEstadisticaCard fila={fila} mis={mis} />
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    );
  }

  return (
    <div className="min-w-0 space-y-6">
      <header className="flex min-w-0 flex-col gap-3">
        <h1 className="text-xl font-semibold text-slate-900 sm:text-2xl">
          Estadísticas de {jugadorSeleccionado.nombre ?? 'jugador'}
        </h1>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm text-slate-500">{modoLod
              ? 'Tu ranking en League of Dodgeball. Para ver un equipo, usá la barra de arriba.'
              : `Tus números ${equipoSeleccionado ? `con ${equipoSeleccionado.nombre}` : 'con todos tus equipos'}. Para cambiar de equipo o ver LoD, usá la barra de arriba.`}</p>
          {modoLod ? null : <button
            type="button"
            onClick={() => setModalAbierto(true)}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-emerald-600 px-4 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-700"
          >
            <PencilSquareIcon className="h-4 w-4" aria-hidden="true" />
            Solicitar registro
          </button>}
        </div>
      </header>

      {modoLod ? <EstadisticasLod key={jugadorId} jugadorId={jugadorId} filas={delContexto} /> : (
      <>
      {errorResumen ? (
        <section role="alert" className="flex flex-col items-start gap-3 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-4 text-sm text-rose-800">
          <p>No pudimos cargar las estadísticas de este jugador.</p>
          <button
            type="button"
            onClick={() => setReintento((n) => n + 1)}
            className="min-h-[44px] rounded-lg bg-rose-700 px-4 text-sm font-semibold text-white hover:bg-rose-800"
          >
            Reintentar
          </button>
        </section>
      ) : null}

      <div className={`grid grid-cols-2 gap-3 ${temporadas.length > 1 ? 'sm:grid-cols-3' : ''}`}>
        <SelectFiltro etiqueta="Año" valor={anioActual} onChange={setAnio} opciones={[{ valor: '', texto: 'Todos' }, ...anios.map((a) => ({ valor: a, texto: a }))]} />
        <SelectFiltro etiqueta="Competencia" valor={competenciaActual} onChange={setCompetencia} opciones={[{ valor: '', texto: 'Todas' }, ...competencias.map((c) => ({ valor: c, texto: c }))]} />
        {temporadas.length > 1 ? (
          <SelectFiltro etiqueta="Temporada" valor={temporadaActual} onChange={setTemporada} opciones={[{ valor: '', texto: 'Todas' }, ...temporadas.map((t) => ({ valor: t, texto: t }))]} />
        ) : null}
      </div>

      <UltimoPartidoHero fila={ultimo} />
      <EvolucionEstadisticas filas={queSuman} totales={totales} />

      <section aria-labelledby="mis-partidos" className="min-w-0 space-y-3">
        <FiltroFuente valor={fuente} onChange={setFuente} conteo={conteo} />

        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 id="mis-partidos" className="text-lg font-semibold text-slate-900">Mis partidos</h2>
          <button
            type="button"
            onClick={() => void mis.abrirElegirPartido()}
            disabled={mis.ocupado}
            className="min-h-[44px] rounded-lg border border-slate-300 bg-white px-4 text-sm font-semibold text-brand-600 hover:bg-slate-50 disabled:opacity-50"
          >
            Cargar un partido
          </button>
        </div>

        {mis.errorCarga ? (
          <p role="alert" className="flex flex-wrap items-center gap-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">
            No pudimos cargar tus números.
            <button type="button" onClick={() => void mis.recargar()} className="min-h-[44px] font-semibold underline">
              Reintentar
            </button>
          </p>
        ) : null}

        {lista}
      </section>
      </>
      )}

      <EditorMisNumeros mis={mis} />

      <ModalSolicitudEstadisticas
        isOpen={modalAbierto}
        jugadorId={jugadorId}
        jugadorNombre={jugadorSeleccionado.nombre}
        onClose={() => setModalAbierto(false)}
      />
    </div>
  );
};

export default EstadisticasPage;
