import { useEffect, useMemo, useState } from 'react';
import { PencilSquareIcon } from '@heroicons/react/24/outline';
import { useJugador } from '../../../app/providers/JugadorContext';
import { useEquipo } from '../../../app/providers/EquipoContext';
import { getResumenEstadisticasJugador } from '../services/estadisticasService';
import ModalSolicitudEstadisticas from '../components/ModalSolicitudEstadisticas';
import EditorMisNumeros from '../components/EditorMisNumeros';
import PartidoEstadisticaCard from '../components/PartidoEstadisticaCard';
import FiltroFuente from '../components/FiltroFuente';
import MarcoEstadisticas from '../components/MarcoEstadisticas';
import TotalesPorMetrica from '../components/TotalesPorMetrica';
import EstadisticasLod from '../components/EstadisticasLod';
import SelectFiltro from '../components/SelectFiltro';
import { useMisNumeros } from '../hooks/useMisNumeros';
import {
  agruparPorTorneo,
  anioDe,
  filtrarPorContexto,
  filtrarPorFuente,
  sumarTotales,
  unificarPartidos,
  type Contexto,
  type FilaResumenPartido,
  type FuenteFiltro,
  ORIGEN_LABEL,
} from '../utils/misPartidos';

/**
 * Estadísticas del jugador en UNA sola superficie: cada partido aparece una vez, con su fuente
 * como etiqueta. El filtro de fuente decide qué se suma: los totales y el gráfico se recalculan sobre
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

  const textoVacio = `${equipoSeleccionado ? `Todavía no hay estadísticas tuyas con ${equipoSeleccionado.nombre}.` : 'Todavía no hay estadísticas tuyas.'} Se cargan desde las planillas de los partidos que jugás, o podés cargar tus números en un partido.`;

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
        {textoVacio}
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
            <h2 className="text-sm font-semibold text-slate-700 [overflow-wrap:anywhere]">
              {titulo} <span className="font-normal text-slate-500">({partidos.length})</span>
            </h2>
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

  const nombre = jugadorSeleccionado.nombre ?? 'jugador';
  const alertas = (
    <>
      {errorResumen ? (
        <div role="alert" className="flex shrink-0 items-center justify-between gap-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-2 text-sm text-rose-800">
          No pudimos cargar las estadísticas de este jugador.
          <button type="button" onClick={() => setReintento((n) => n + 1)} className="min-h-[44px] shrink-0 font-semibold underline">
            Reintentar
          </button>
        </div>
      ) : null}
      {mis.errorCarga ? (
        <div role="alert" className="flex shrink-0 items-center justify-between gap-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-2 text-sm text-rose-800">
          No pudimos cargar tus números.
          <button type="button" onClick={() => void mis.recargar()} className="min-h-[44px] shrink-0 font-semibold underline">
            Reintentar
          </button>
        </div>
      ) : null}
    </>
  );
  const puestos = [anioActual, competenciaActual, temporadaActual, fuente === 'todas' ? '' : ORIGEN_LABEL[fuente]].filter(Boolean);
  // Los que no suman no cambian el gráfico: ahí no se anuncian.
  const puestosQueSuman = queSuman === todas && fuente !== 'todas' ? puestos.slice(0, -1) : puestos;

  let evolucion;
  if (cargandoLista) {
    evolucion = <div role="status" className="min-h-0 flex-1 animate-pulse rounded-2xl bg-slate-200"><span className="sr-only">Cargando estadísticas…</span></div>;
  } else if (totales.partidos === 0) {
    evolucion = errorResumen ? null : (
      <p className="flex min-h-0 flex-1 items-center justify-center rounded-2xl border border-dashed border-slate-200 bg-white px-4 text-center text-sm text-slate-600">
        {todas.length > 0 ? 'Ninguno de estos partidos tiene números que sumen. Los ves en «Partidos».' : textoVacio}
      </p>
    );
  } else evolucion = <TotalesPorMetrica filas={queSuman} totales={totales} filtros={puestosQueSuman} />;

  return (
    <>
      {modoLod ? <EstadisticasLod key={jugadorId} jugadorId={jugadorId} jugador={nombre} filas={delContexto} /> : (
        <MarcoEstadisticas
          jugador={nombre}
          activos={puestos.length}
          onLimpiar={() => {
            setAnio('');
            setCompetencia('');
            setTemporada('');
            setFuente('todas');
          }}
          filtros={
            <>
              <SelectFiltro etiqueta="Año" valor={anioActual} onChange={setAnio} opciones={[{ valor: '', texto: 'Todos' }, ...anios.map((a) => ({ valor: a, texto: a }))]} />
              <SelectFiltro etiqueta="Competencia" valor={competenciaActual} onChange={setCompetencia} opciones={[{ valor: '', texto: 'Todas' }, ...competencias.map((c) => ({ valor: c, texto: c }))]} />
              {temporadas.length > 1 ? (
                <SelectFiltro etiqueta="Temporada" valor={temporadaActual} onChange={setTemporada} opciones={[{ valor: '', texto: 'Todas' }, ...temporadas.map((t) => ({ valor: t, texto: t }))]} />
              ) : null}
              <FiltroFuente valor={fuente} onChange={setFuente} conteo={conteo} />
            </>
          }
          evolucion={<>{alertas}{evolucion}</>}
          partidos={
            <>
              {alertas}
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => void mis.abrirElegirPartido()}
                  disabled={mis.ocupado}
                  className="min-h-[44px] flex-1 rounded-lg border border-slate-300 bg-white px-3 text-sm font-semibold text-brand-700 hover:bg-slate-50 disabled:opacity-50 sm:flex-none"
                >
                  Cargar un partido
                </button>
                <button
                  type="button"
                  onClick={() => setModalAbierto(true)}
                  className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-lg border border-slate-300 bg-white px-3 text-sm font-semibold text-slate-700 hover:bg-slate-50 sm:flex-none"
                >
                  <PencilSquareIcon className="h-4 w-4" aria-hidden="true" />
                  Solicitar registro
                </button>
              </div>
              {lista}
            </>
          }
        />
      )}

      <EditorMisNumeros mis={mis} />

      <ModalSolicitudEstadisticas
        isOpen={modalAbierto}
        jugadorId={jugadorId}
        jugadorNombre={jugadorSeleccionado.nombre}
        onClose={() => setModalAbierto(false)}
      />
    </>
  );
};

export default EstadisticasPage;
