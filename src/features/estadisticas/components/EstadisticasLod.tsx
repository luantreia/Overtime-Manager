import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import SelectFiltro from './SelectFiltro';
import TotalesCompactos from './TotalesCompactos';
import { TotalesLinea } from './PartidoEstadisticaCard';
import { useLodJugador } from '../../lod/hooks/useLodJugador';
import LineaTiempo from './LineaTiempo';
import { carrilesDeRating, cuartoDe, nombreCuarto, sinTablaPropia, tramoDelHistorico, type LineaRanking } from '../../lod/utils/lineasRating';
import { getCuartos, getDetalleRanking, getPuesto, type AmbitoRanking } from '../../lod/services/lodJugadorService';
import { conSigno, RESULTADO_LABEL } from '../../lod/utils/lodJugador';
import { formatFechaPartido } from '../../../shared/utils/fechaPartido';
import { sumarTotales, type PartidoUnificado } from '../utils/misPartidos';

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
 * Estadísticas en modo LoD, histórico o de un cuarto. La línea de tiempo muestra el global y todas las
 * competencias; «Ranking» elige de cuál son los números y la lista de partidos.
 * `filas` son los números cargados (throws, hits…) de los partidos LoD, si los hay.
 */
const EstadisticasLod = ({ jugadorId, filas }: { jugadorId: string; filas: PartidoUnificado[] }) => {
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

  const carriles = useMemo(() => carrilesDeRating(resultado?.lineas ?? []), [resultado]);

  const reintentar = (alTocar: () => void) => (
    <section role="alert" className="flex flex-col items-start gap-3 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-4 text-sm text-rose-800">
      <p>No pudimos cargar tu ranking de LoD.</p>
      <button type="button" onClick={alTocar} className="min-h-[44px] rounded-lg bg-rose-700 px-4 text-sm font-semibold text-white hover:bg-rose-800">
        Reintentar
      </button>
    </section>
  );
  const esperando = (
    <div role="status" className="h-40 animate-pulse rounded-2xl bg-slate-200"><span className="sr-only">Cargando ranking…</span></div>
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

  let cuerpo;
  if (!actual) cuerpo = esperando;
  else if (!actual.lineas) cuerpo = reintentar(() => setIntento((i) => i + 1));
  else if (!rating || !rating.matchesPlayed) cuerpo = <p className={VACIO}>No jugaste partidos de este ranking en esa temporada. Probá con otro en «Ranking».</p>;
  else {
    const tiles = [
      ['Rating', n(rating.rating)],
      ['Puesto', actual.puesto && !linea?.esTramo ? `${actual.puesto}.º` : '–'],
      ['Partidos', n(rating.matchesPlayed)],
      [rating.draws ? 'Gan. – emp. – perd.' : 'Gan. – perd.', [rating.wins, ...(rating.draws ? [rating.draws] : []), rating.losses].join(' – ')],
    ];
    cuerpo = (
      <>
        <dl className="grid grid-cols-2 gap-2 sm:grid-cols-4 sm:gap-4">
          {tiles.map(([titulo, valor]) => (
            <div key={titulo} className="min-w-0 rounded-2xl border border-slate-200 bg-white px-1 py-3 text-center shadow-card">
              <dt className="text-xs text-slate-500">{titulo}</dt>
              <dd className="mt-1 text-lg font-semibold tabular-nums text-slate-900 sm:text-xl">{valor}</dd>
            </div>
          ))}
        </dl>
        {conNumeros.some((f) => f.totales) ? <TotalesCompactos totales={sumarTotales(conNumeros)} /> : null}
        <section aria-labelledby="partidos-lod" className="space-y-3">
          <h2 id="partidos-lod" className="text-lg font-semibold text-slate-900">Partidos que movieron tu rating</h2>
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
    <div className="min-w-0 space-y-6">
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        <SelectFiltro etiqueta="Ranking" valor={ambitoActual} onChange={setAmbito} opciones={ambitos.map((a) => ({ valor: a.id, texto: a.nombre }))} />
        <SelectFiltro etiqueta="Modalidad" valor={elegido?.clave ?? ''} onChange={setNivel} opciones={niveles.map((x) => ({ valor: x.clave, texto: x.texto }))} />
        <SelectFiltro
          etiqueta="Temporada"
          valor={temporadaActual}
          onChange={setTemporada}
          opciones={[{ valor: '', texto: 'Histórico' }, ...opcionesCuarto.map((c) => ({ valor: c, texto: nombreCuarto(c) }))]}
        />
      </div>
      {actual && carriles.length ? <LineaTiempo titulo="Rating, partido a partido" carriles={carriles} formato={String} activo={ambitoActual} /> : null}
      {cuerpo}
    </div>
  );
};

export default EstadisticasLod;
