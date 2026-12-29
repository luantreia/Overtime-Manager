import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import SelectFiltro from '../../estadisticas/components/SelectFiltro';
import TotalesCompactos from '../../estadisticas/components/TotalesCompactos';
import { TotalesLinea } from '../../estadisticas/components/PartidoEstadisticaCard';
import LineaTiempo from '../../estadisticas/components/LineaTiempo';
import MarcoEstadisticas from '../../estadisticas/components/MarcoEstadisticas';
import { useLodJugador } from '../hooks/useLodJugador';
import { carrilesDeRating, cuartoDe, nombreCuarto, sinTablaPropia, tramoDelHistorico, type LineaRanking } from '../utils/lineasRating';
import { getCuartos, getDetalleRanking, getPuesto, type AmbitoRanking } from '../services/lodJugadorService';
import { conSigno, RESULTADO_LABEL } from '../utils/lodJugador';
import { formatFechaPartido } from '../../../shared/utils/fechaPartido';
import { sumarTotales, type PartidoUnificado } from '../../estadisticas/utils/misPartidos';

const SERIES = [{ id: 'rating', nombre: 'Rating', color: '#2341d9' }];
const n = (v: number) => Math.round(v).toLocaleString('es-AR');
const VACIO = 'rounded-2xl border border-dashed border-slate-200 bg-white px-4 py-8 text-center text-sm text-slate-500';

type Resultado = { clave: string; lineas: LineaRanking[] | null; puesto: number | null };

const cargarLinea = async (jugadorId: string, id: string, nombre: string, donde: Omit<AmbitoRanking, 'competenciaId'>): Promise<LineaRanking> => {
  const ambito = { ...donde, competenciaId: id || null };
  const propio = await getDetalleRanking(jugadorId, ambito);
  if (propio.rating?.matchesPlayed || !sinTablaPropia(donde.temporada)) return { id, nombre, ...propio, esTramo: false };
  const historico = await getDetalleRanking(jugadorId, { ...ambito, temporada: '' });
  return { id, nombre, ...tramoDelHistorico(historico, donde.temporada), esTramo: true };
};

/**
 * Ranking LoD del jugador, histórico o de un cuarto. La línea de tiempo muestra el global y todas las
 * competencias; «Ranking» elige de cuál son los números y la lista de partidos.
 * `filas` son los números cargados (throws, hits…) de los partidos LoD, si los hay.
 */
const RankingLod = ({ jugadorId, jugador, filas }: { jugadorId: string; jugador: string; filas: PartidoUnificado[] }) => {
  const { datos, cargando, error, recargar } = useLodJugador(jugadorId);
  const [ambito, setAmbito] = useState('');
  const [nivel, setNivel] = useState('');
  const [temporada, setTemporada] = useState('');
  const [cuartos, setCuartos] = useState<string[]>([]);
  const [resultado, setResultado] = useState<Resultado | null>(null);
  const [intento, setIntento] = useState(0);

  const rankings = useMemo(() => datos?.rankings ?? [], [datos]);
  // Vienen del que más jugaste al que menos: el primero es el que se abre.
  const niveles = [...new Map(rankings.map((r) => [`${r.modalidad}|${r.categoria}`, r])).entries()]
    .map(([clave, r]) => ({ clave, texto: [r.modalidad, r.categoria].filter(Boolean).join(' · ') || 'General', r }));
  const elegido = niveles.find((x) => x.clave === nivel) ?? niveles[0];
  const modalidad = elegido?.r.modalidad ?? null;
  const categoria = elegido?.r.categoria ?? null;
  const hayRanking = Boolean(elegido);
  const ambitos = useMemo(
    () => rankings
      .filter((r) => r.modalidad === modalidad && r.categoria === categoria)
      .map((r) => ({ id: r.competencia?._id ?? '', nombre: r.competencia?.nombre ?? 'Global' }))
      .sort((a, b) => Number(a.id !== '') - Number(b.id !== '')),
    [rankings, modalidad, categoria],
  );
  const ambitoActual = ambitos.some((a) => a.id === ambito) ? ambito : ambitos[0]?.id ?? '';
  // Los que tienen ranking en alguna de sus competencias y los que jugó, aunque no tuvieran tabla propia.
  const opcionesCuarto = [...new Set([...cuartos, ...(datos?.partidos ?? []).filter((p) => p.delta !== null).map((p) => cuartoDe(p.fecha))])].sort().reverse();
  const temporadaActual = opcionesCuarto.includes(temporada) ? temporada : '';
  const clave = [jugadorId, ambitoActual, modalidad, categoria, temporadaActual, intento].join('|');

  useEffect(() => {
    let vigente = true;
    Promise.all(ambitos.map((a) => getCuartos(a.id || null)))
      .then((listas) => vigente && setCuartos(listas.flat()))
      .catch((err) => console.error(err));
    return () => {
      vigente = false;
    };
  }, [ambitos]);

  useEffect(() => {
    if (!hayRanking) return;
    let vigente = true;
    const donde = { modalidad, categoria, temporada: temporadaActual };
    Promise.all([
      Promise.all(ambitos.map((a) => cargarLinea(jugadorId, a.id, a.nombre, donde))),
      getPuesto(jugadorId, { ...donde, competenciaId: ambitoActual || null }),
    ])
      .then(([lineas, puesto]) => vigente && setResultado({ clave, lineas, puesto }))
      .catch((err) => {
        console.error(err);
        if (vigente) setResultado({ clave, lineas: null, puesto: null });
      });
    return () => {
      vigente = false;
    };
  }, [hayRanking, jugadorId, ambitos, ambitoActual, modalidad, categoria, temporadaActual, clave]);

  const carriles = useMemo(() => carrilesDeRating(resultado?.lineas ?? [], new Map(filas.map((f) => [f.id, f.sets]))), [resultado, filas]);

  const reintentar = (alTocar: () => void) => (
    <section role="alert" className="flex flex-col items-start gap-3 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-4 text-sm text-rose-800">
      <p>No pudimos cargar tu ranking de LoD.</p>
      <button type="button" onClick={alTocar} className="min-h-[44px] rounded-lg bg-rose-700 px-4 text-sm font-semibold text-white hover:bg-rose-800">
        Reintentar
      </button>
    </section>
  );
  const esperando = (
    <div role="status" className="min-h-40 flex-1 animate-pulse rounded-2xl bg-slate-200"><span className="sr-only">Cargando ranking…</span></div>
  );

  if (error) return reintentar(recargar);
  if (cargando) return esperando;
  if (!hayRanking) {
    return (
      <div className={VACIO}>
        <p>Todavía no tenés rating de LoD: aparece cuando se cierra tu primer partido.</p>
        <Link to="/plaza" className="mt-2 inline-flex min-h-11 items-center font-semibold text-brand-700 underline">Buscar un partido en La Plaza</Link>
      </div>
    );
  }

  const actual = resultado?.clave === clave ? resultado : null;
  const linea = actual?.lineas?.find((l) => l.id === ambitoActual) ?? null;
  const rating = linea?.rating ?? null;
  const historial = linea?.history.filter((h) => h.partidoId && typeof h.delta === 'number') ?? [];
  const filaDe = new Map(filas.map((f) => [f.id, f]));
  const conNumeros = historial.flatMap((h) => filaDe.get(h.partidoId!._id) ?? []);
  const nombrePartido = new Map((datos?.partidos ?? []).map((p) => [p._id, p.competencia?.nombre ?? 'La Plaza']));

  const nombreAmbito = ambitos.find((a) => a.id === ambitoActual)?.nombre ?? 'Global';
  const activos = [ambitoActual !== (ambitos[0]?.id ?? ''), elegido !== niveles[0], temporadaActual !== ''].filter(Boolean).length;

  let evolucion;
  let partidos;
  if (!actual) evolucion = partidos = esperando;
  else if (!actual.lineas) evolucion = partidos = reintentar(() => setIntento((i) => i + 1));
  else {
    const sinPartidos = <p className={VACIO}>No jugaste partidos de este ranking en esa temporada. Probá con otro en «Filtros».</p>;
    const tiles = [
      ['Rating', rating ? n(rating.rating) : '–'],
      ['Puesto', actual.puesto && !linea?.esTramo ? `${actual.puesto}.º` : '–'],
      ['Partidos', n(rating?.matchesPlayed ?? 0)],
      [rating?.draws ? 'G – E – P' : 'G – P', rating ? [rating.wins, ...(rating.draws ? [rating.draws] : []), rating.losses].join(' – ') : '–'],
    ];
    evolucion = (
      <>
        <dl className="grid shrink-0 grid-cols-4 gap-1 sm:gap-4">
          {tiles.map(([titulo, valor]) => (
            <div key={titulo} className="min-w-0 rounded-xl border border-slate-200 bg-white py-1.5 text-center shadow-card sm:py-3">
              <dt className="text-2xs text-slate-600 sm:text-xs">{titulo}</dt>
              <dd className="text-base font-semibold tabular-nums text-slate-900 sm:text-xl">{valor}</dd>
            </div>
          ))}
        </dl>
        {carriles.length ? <LineaTiempo titulo="Rating" bajada={[nombreAmbito, elegido?.texto, temporadaActual ? nombreCuarto(temporadaActual) : 'Histórico'].join(' · ')} carriles={carriles} series={SERIES} formato={String} activo={ambitoActual} /> : sinPartidos}
      </>
    );
    partidos = !historial.length ? sinPartidos : (
      <>
        {conNumeros.some((f) => f.totales) ? <TotalesCompactos totales={sumarTotales(conNumeros)} /> : null}
        <section aria-labelledby="partidos-lod" className="space-y-3">
          <h2 id="partidos-lod" className="text-base font-semibold text-slate-900">Partidos que movieron tu rating</h2>
          <ul className="divide-y divide-slate-200 rounded-2xl border border-slate-200 bg-white shadow-card">
            {historial.map((h) => {
              const partido = h.partidoId!;
              const totales = filaDe.get(partido._id)?.totales;
              const delta = h.delta ?? 0;
              return (
                <li key={h._id}>
                  <Link to={`/partidos/${partido._id}`} className="flex min-h-[60px] flex-wrap items-center gap-x-4 gap-y-1 px-4 py-3 hover:bg-slate-50">
                    <span className="min-w-0 flex-1">
                      <span className="block text-sm font-semibold text-slate-900">{h.outcome ? RESULTADO_LABEL[h.outcome] : 'Jugaste'}</span>
                      <span className="block text-xs text-slate-500">{formatFechaPartido(partido.fecha)} · {nombrePartido.get(partido._id) ?? 'LoD'}</span>
                    </span>
                    {totales ? <div className="order-last basis-full sm:order-none sm:basis-auto"><TotalesLinea totales={totales} /></div> : null}
                    <span className={`text-base font-semibold tabular-nums ${delta > 0 ? 'text-emerald-700' : delta < 0 ? 'text-rose-700' : 'text-slate-600'}`}>
                      {conSigno(delta)}
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </section>
      </>
    );
  }

  return (
    <MarcoEstadisticas
      titulo={`Ranking LoD de ${jugador}`}
      tituloSiempre
      pestanas={[
        { id: 'evolucion', label: 'Evolución', contenido: evolucion },
        { id: 'partidos', label: 'Partidos', contenido: partidos, scroll: true },
      ]}
      activos={activos}
      onLimpiar={() => {
        setAmbito('');
        setNivel('');
        setTemporada('');
      }}
      filtros={
        <>
          <SelectFiltro etiqueta="Ranking" valor={ambitoActual} onChange={setAmbito} opciones={ambitos.map((a) => ({ valor: a.id, texto: a.nombre }))} />
          <SelectFiltro etiqueta="Modalidad" valor={elegido?.clave ?? ''} onChange={setNivel} opciones={niveles.map((x) => ({ valor: x.clave, texto: x.texto }))} />
          <SelectFiltro
            etiqueta="Temporada"
            valor={temporadaActual}
            onChange={setTemporada}
            opciones={[{ valor: '', texto: 'Histórico' }, ...opcionesCuarto.map((c) => ({ valor: c, texto: nombreCuarto(c) }))]}
          />
        </>
      }
    />
  );
};

export default RankingLod;
