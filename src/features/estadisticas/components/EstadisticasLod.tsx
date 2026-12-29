import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import SelectFiltro from './SelectFiltro';
import TotalesCompactos from './TotalesCompactos';
import { TotalesLinea } from './PartidoEstadisticaCard';
import { useLodJugador } from '../../lod/hooks/useLodJugador';
import { getDetalleRanking, getPuesto, getTemporadasRanking, type DetalleRanking, type TemporadaRanking } from '../../lod/services/lodJugadorService';
import { conSigno, RESULTADO_LABEL } from '../../lod/utils/lodJugador';
import { formatFechaPartido } from '../../../shared/utils/fechaPartido';
import { sumarTotales, type PartidoUnificado } from '../utils/misPartidos';

const n = (v: number) => Math.round(v).toLocaleString('es-AR');
const VACIO = 'rounded-2xl border border-dashed border-slate-200 bg-white px-4 py-8 text-center text-sm text-slate-500';

/** Rating después de cada partido, del más viejo al más nuevo. */
const LineaRating = ({ puntos }: { puntos: number[] }) => {
  const min = Math.min(...puntos);
  const alto = Math.max(1, Math.max(...puntos) - min);
  const trazo = puntos.map((v, i) => `${(i / (puntos.length - 1)) * 1000},${150 - ((v - min) / alto) * 140}`).join(' ');
  return (
    <section aria-labelledby="titulo-rating" className="rounded-2xl border border-slate-200 bg-white p-4 shadow-card">
      <h2 id="titulo-rating" className="text-base font-semibold text-slate-900">Tu rating, partido a partido</h2>
      <svg
        role="img"
        aria-label={`Empezó en ${n(puntos[0])} y ahora está en ${n(puntos[puntos.length - 1])}`}
        viewBox="0 0 1000 160"
        preserveAspectRatio="none"
        className="mt-3 h-36 w-full text-brand-600"
      >
        <polyline points={trazo} fill="none" stroke="currentColor" strokeWidth={3} vectorEffect="non-scaling-stroke" />
      </svg>
      <p className="mt-1 flex justify-between text-xs tabular-nums text-slate-600">
        <span>Inicio: {n(puntos[0])}</span>
        <span>Ahora: {n(puntos[puntos.length - 1])}</span>
      </p>
    </section>
  );
};

/**
 * Estadísticas en modo LoD: el ranking global o el de una competencia, histórico o de un cuarto.
 * `filas` son los números cargados (throws, hits…) de los partidos LoD, si los hay.
 */
const EstadisticasLod = ({ jugadorId, filas }: { jugadorId: string; filas: PartidoUnificado[] }) => {
  const { datos, cargando, error, recargar } = useLodJugador(jugadorId);
  const [ambito, setAmbito] = useState('');
  const [nivel, setNivel] = useState('');
  const [temporada, setTemporada] = useState('');
  const [temporadas, setTemporadas] = useState<TemporadaRanking[]>([]);
  const [detalle, setDetalle] = useState<{ clave: string; datos: DetalleRanking | null; puesto: number | null } | null>(null);
  const [intento, setIntento] = useState(0);

  const rankings = useMemo(() => datos?.rankings ?? [], [datos]);
  const ambitos = [...new Map(rankings.map((r) => [r.competencia?._id ?? '', r.competencia?.nombre ?? 'Global'])).entries()]
    .sort(([a], [b]) => Number(a !== '') - Number(b !== ''));
  const ambitoActual = ambitos.some(([id]) => id === ambito) ? ambito : ambitos[0]?.[0] ?? '';
  // Vienen del que más jugaste al que menos: el primero es el que se abre.
  const niveles = rankings
    .filter((r) => (r.competencia?._id ?? '') === ambitoActual)
    .map((r) => ({ clave: `${r.modalidad}|${r.categoria}`, texto: [r.modalidad, r.categoria].filter(Boolean).join(' · ') || 'General', r }));
  const elegido = niveles.find((x) => x.clave === nivel) ?? niveles[0];
  const modalidad = elegido?.r.modalidad ?? null;
  const categoria = elegido?.r.categoria ?? null;
  const temporadaActual = temporadas.some((t) => t._id === temporada) ? temporada : '';
  const hayRanking = Boolean(elegido);
  const clave = [jugadorId, ambitoActual, modalidad, categoria, temporadaActual, intento].join('|');

  useEffect(() => {
    if (!hayRanking) return;
    let vigente = true;
    setTemporadas([]);
    getTemporadasRanking(ambitoActual || null)
      .then((t) => vigente && setTemporadas(t))
      .catch((err) => console.error(err));
    return () => {
      vigente = false;
    };
  }, [hayRanking, ambitoActual]);

  useEffect(() => {
    if (!hayRanking) return;
    let vigente = true;
    const donde = { competenciaId: ambitoActual || null, modalidad, categoria, temporada: temporadaActual };
    Promise.all([getDetalleRanking(jugadorId, donde), getPuesto(jugadorId, donde)])
      .then(([d, puesto]) => vigente && setDetalle({ clave, datos: d, puesto }))
      .catch((err) => {
        console.error(err);
        if (vigente) setDetalle({ clave, datos: null, puesto: null });
      });
    return () => {
      vigente = false;
    };
  }, [hayRanking, jugadorId, ambitoActual, modalidad, categoria, temporadaActual, clave]);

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

  const actual = detalle?.clave === clave ? detalle : null;
  const rating = actual?.datos?.rating ?? null;
  const historial = actual?.datos?.history.filter((h) => h.partidoId && typeof h.delta === 'number') ?? [];
  const viejoANuevo = [...historial].reverse();
  const puntos = viejoANuevo.length
    ? [viejoANuevo[0].preRating, ...viejoANuevo.map((h) => h.postRating)].filter((v): v is number => typeof v === 'number')
    : [];
  const filaDe = new Map(filas.map((f) => [f.id, f]));
  const conNumeros = historial.flatMap((h) => filaDe.get(h.partidoId!._id) ?? []);
  const nombrePartido = new Map((datos?.partidos ?? []).map((p) => [p._id, p.competencia?.nombre ?? 'La Plaza']));

  let cuerpo;
  if (!actual) cuerpo = esperando;
  else if (!actual.datos) cuerpo = reintentar(() => setIntento((i) => i + 1));
  else if (!rating || !rating.matchesPlayed) cuerpo = <p className={VACIO}>No jugaste partidos de este ranking en esa temporada.</p>;
  else {
    const tiles = [
      ['Rating', n(rating.rating)],
      ['Puesto', actual.puesto ? `${actual.puesto}.º` : '–'],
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
        {puntos.length > 1 ? <LineaRating puntos={puntos} /> : null}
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
        <SelectFiltro etiqueta="Ranking" valor={ambitoActual} onChange={setAmbito} opciones={ambitos.map(([valor, texto]) => ({ valor, texto }))} />
        <SelectFiltro etiqueta="Modalidad" valor={elegido?.clave ?? ''} onChange={setNivel} opciones={niveles.map((x) => ({ valor: x.clave, texto: x.texto }))} />
        <SelectFiltro
          etiqueta="Temporada"
          valor={temporadaActual}
          onChange={setTemporada}
          opciones={[{ valor: '', texto: 'Histórico' }, ...temporadas.map((t) => ({ valor: t._id, texto: t.nombre }))]}
        />
      </div>
      {cuerpo}
    </div>
  );
};

export default EstadisticasLod;
