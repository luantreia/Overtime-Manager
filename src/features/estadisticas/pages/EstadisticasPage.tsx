import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useJugador } from '../../../app/providers/JugadorContext';
import { useEquipo } from '../../../app/providers/EquipoContext';
import ComoVengo from '../components/ComoVengo';
import DondeRindo from '../components/DondeRindo';
import EditorMisNumeros from '../components/EditorMisNumeros';
import MarcoEstadisticas from '../components/MarcoEstadisticas';
import PartidosDestacados from '../components/PartidosDestacados';
import SelectFiltro from '../components/SelectFiltro';
import { useMisNumeros } from '../hooks/useMisNumeros';
import { useResumenJugador } from '../hooks/useResumenJugador';
import { filtrarPorContexto, unificarPartidos, type Contexto } from '../utils/misPartidos';
import {
  conNumeros, DIMENSION_LABEL, DIMENSIONES, filtrar, resolverFiltros, tendenciaDe,
  type Dimension, type Filtros, type MetricaJuego,
} from '../utils/rendimiento';

const SIN_FILTROS: Filtros = { modalidad: '', categoria: '', anio: '', competencia: '', temporada: '' };

/**
 * «¿Cómo vengo jugando?»: tus últimos partidos contra los anteriores, dónde rendís mejor y qué
 * partidos lo explican. Los filtros deciden qué se calcula en las tres. De qué equipo, o si es LoD,
 * lo decide el selector de la barra. El rating de LoD está en /lod/ranking.
 */
const EstadisticasPage = () => {
  const { jugadorSeleccionado } = useJugador();
  const { equipos, equipoSeleccionado, modoLod, loading: cargandoEquipos } = useEquipo();
  const jugadorId = jugadorSeleccionado?.id ?? '';
  const resumen = useResumenJugador(jugadorId);
  const mis = useMisNumeros(jugadorId);
  const [pedidos, setPedidos] = useState<Partial<Filtros>>({});
  const [metrica, setMetrica] = useState<MetricaJuego>('hits');
  const [dimension, setDimension] = useState<Dimension>('modalidad');

  const delContexto = useMemo(() => {
    let contexto: Contexto = { tipo: 'todos', ids: equipos.map((e) => e.id) };
    if (modoLod) contexto = { tipo: 'lod' };
    else if (equipoSeleccionado) contexto = { tipo: 'equipo', id: equipoSeleccionado.id };
    return filtrarPorContexto(unificarPartidos(resumen.filas, mis.filas), contexto);
  }, [resumen.filas, mis.filas, modoLod, equipoSeleccionado, equipos]);

  if (!jugadorSeleccionado) {
    return (
      <div className="rounded-2xl border border-dashed border-slate-300 bg-white/70 px-6 py-12 text-center">
        <h1 className="text-xl font-semibold text-slate-900">Seleccioná un jugador</h1>
        <p className="mt-2 text-sm text-slate-500">Elegí un jugador para ver sus estadísticas.</p>
      </div>
    );
  }

  // Foam y Cloth no se comparan entre sí sin querer: se abre en la del último partido.
  const modalidadInicial = conNumeros(delContexto).find((f) => f.modalidad)?.modalidad ?? '';
  const { filtros, opciones } = resolverFiltros(delContexto, { ...SIN_FILTROS, modalidad: modalidadInicial, ...pedidos });
  const visibles = filtrar(delContexto, filtros);
  // La temporada ya nombra su competencia: no se repite.
  const puestos = DIMENSIONES.filter((d) => !(d === 'competencia' && filtros.temporada)).map((d) => ({ d, valor: filtros[d] })).filter((p) => p.valor);
  const textoFiltros = puestos.map((p) => p.valor).join(' · ');
  const activos = DIMENSIONES.filter((d) => filtros[d] !== (d === 'modalidad' ? modalidadInicial : '')).length;

  const cargando = cargandoEquipos || resumen.cargando;
  const hayNumeros = conNumeros(visibles).length > 0;
  const botonCargar = (
    <button
      type="button"
      disabled={mis.ocupado}
      onClick={() => void mis.abrirElegirPartido()}
      className="min-h-[44px] rounded-lg border border-slate-300 bg-white px-4 font-semibold text-brand-700 hover:bg-slate-50 disabled:opacity-50"
    >
      Cargar mis números
    </button>
  );
  const enlaceRanking = modoLod ? (
    <Link to="/lod/ranking" className="inline-flex min-h-11 shrink-0 items-center self-start text-sm font-semibold text-brand-700 underline">
      Ver mi rating y mi puesto en LoD
    </Link>
  ) : null;

  const alerta = (texto: string, reintentar: () => void) => (
    <div role="alert" className="flex shrink-0 items-center justify-between gap-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-2 text-sm text-rose-800">
      {texto}
      <button type="button" onClick={reintentar} className="min-h-[44px] shrink-0 font-semibold underline">Reintentar</button>
    </div>
  );
  const alertas = (
    <>
      {resumen.error ? alerta('No pudimos cargar tus estadísticas.', resumen.recargar) : null}
      {mis.errorCarga ? alerta('No pudimos cargar los números que anotaste vos.', () => void mis.recargar()) : null}
    </>
  );

  let sinDatos = null;
  if (cargando) {
    sinDatos = <div role="status" className="min-h-40 flex-1 animate-pulse rounded-2xl bg-slate-200"><span className="sr-only">Cargando estadísticas…</span></div>;
  } else if (!hayNumeros && !resumen.error) {
    const donde = modoLod ? ' en LoD' : equipoSeleccionado ? ` con ${equipoSeleccionado.nombre}` : '';
    sinDatos = (
      <div className="flex min-h-0 flex-1 flex-col items-center justify-center gap-4 rounded-2xl border border-dashed border-slate-200 bg-white px-4 py-8 text-center text-sm text-slate-600">
        <p>Todavía no hay estadísticas tuyas{donde}. Salen de las planillas de los partidos que jugás.</p>
        {botonCargar}
      </div>
    );
  }
  const conDatos = !sinDatos && hayNumeros;

  return (
    <>
      <MarcoEstadisticas
        titulo={`Cómo viene jugando ${jugadorSeleccionado.nombre ?? 'el jugador'}`}
        activos={activos}
        onLimpiar={() => setPedidos({})}
        filtros={DIMENSIONES.filter((d) => opciones[d].length > 1 && (d !== 'temporada' || filtros.competencia)).map((d) => (
          <SelectFiltro
            key={d}
            etiqueta={DIMENSION_LABEL[d]}
            valor={filtros[d]}
            onChange={(valor) => setPedidos((antes) => ({ ...antes, [d]: valor }))}
            opciones={[{ valor: '', texto: d === 'anio' ? 'Todos' : 'Todas' }, ...opciones[d].map((v) => ({ valor: v, texto: v }))]}
          />
        ))}
        pestanas={[
          {
            id: 'como-vengo',
            label: 'Cómo vengo',
            contenido: (
              <>
                {alertas}
                {sinDatos}
                {conDatos ? <ComoVengo tendencia={tendenciaDe(visibles)} filtros={textoFiltros} metrica={metrica} onMetrica={setMetrica} /> : null}
                {enlaceRanking}
              </>
            ),
          },
          {
            id: 'donde-rindo',
            label: 'Dónde rindo',
            scroll: true,
            contenido: (
              <>
                {alertas}
                {sinDatos}
                {conDatos ? (
                  <DondeRindo
                    filas={filtrar(delContexto, dimension === 'competencia' ? { ...filtros, temporada: '' } : filtros, dimension)}
                    filtros={puestos.filter((p) => p.d !== dimension && !(dimension === 'competencia' && p.d === 'temporada')).map((p) => p.valor).join(' · ')}
                    dimension={dimension}
                    onDimension={setDimension}
                  />
                ) : null}
              </>
            ),
          },
          {
            id: 'partidos',
            label: 'Partidos',
            scroll: true,
            contenido: (
              <>
                {alertas}
                {cargando ? sinDatos : null}
                {!cargando && visibles.length ? (
                  <PartidosDestacados
                    filas={visibles}
                    filtros={puestos.map((p) => p.valor)}
                    metrica={metrica}
                    onMetrica={setMetrica}
                    onCargar={() => void mis.abrirElegirPartido()}
                    ocupado={mis.ocupado}
                  />
                ) : !cargando ? sinDatos : null}
              </>
            ),
          },
        ]}
      />
      <EditorMisNumeros mis={mis} />
    </>
  );
};

export default EstadisticasPage;
