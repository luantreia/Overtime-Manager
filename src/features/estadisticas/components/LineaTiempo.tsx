import { useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { MagnifyingGlassMinusIcon, MagnifyingGlassPlusIcon } from '@heroicons/react/24/outline';
import { Overlay } from 'overtime-kit';
import TablaSets from './TablaSets';
import { useZoomHorizontal } from '../hooks/useZoomHorizontal';
import {
  ALTO_CARRIL, anchosDeNivel, columnasDe, NIVEL_LABEL, nivelAjustado, nivelDe, rotulosDeMes,
  type Carril, type PuntoTiempo, type Serie,
} from '../utils/lineaTiempo';

interface Props {
  titulo: string;
  /** Qué partidos se están viendo: los filtros puestos, ya que su panel está cerrado. */
  bajada: string;
  carriles: Carril[];
  /** Una línea por serie. Comparten escala: tienen que medirse en lo mismo. */
  series: Serie[];
  formato: (valor: number) => string;
  /** La escala arranca en cero (cantidades) o en el valor más bajo (rating). */
  desdeCero?: boolean;
  /** Carril cuyos datos se ven en el resto de la pantalla. */
  activo?: string;
}

const GRIS = '#94a3b8';
const ALTO_FICHA = { 2: 40, 3: 116 };
const fechaCorta = (d: Date) => d.toLocaleDateString('es-AR', { day: 'numeric', month: 'short' }).replace('.', '');
const BOTON_ZOOM = 'flex h-11 w-11 items-center justify-center rounded-lg text-slate-700 hover:bg-slate-100 disabled:text-slate-300 disabled:hover:bg-transparent';

/**
 * Los partidos en el tiempo: un carril por competencia y una línea por serie, con columnas y escala
 * compartidas. De entrada entra todo, sin scroll. Al acercarse aparece más detalle (ver `Nivel`) y
 * recién ahí se scrollea.
 */
const LineaTiempo = ({ titulo, bajada, carriles, series, formato, desdeCero = false, activo }: Props) => {
  const [elegido, setElegido] = useState<string | null>(null);
  const tocado = useRef<HTMLButtonElement | null>(null);
  const columnas = useMemo(() => columnasDe(carriles), [carriles]);
  const anchos = useMemo(() => anchosDeNivel(Math.max(0, ...carriles.flatMap((c) => c.puntos.map((p) => p.sets.length)))), [carriles]);
  const { refCaja, base, ancho, alto, ampliado, irA } = useZoomHorizontal(columnas.length, anchos[anchos.length - 1], columnas.map((c) => c.id).join());

  if (!columnas.length) return null;

  const altoCarril = (alto - 20) / carriles.length;
  const nivelBase = nivelAjustado(base, anchos, altoCarril);
  const nivel = ampliado ? nivelDe(ancho, anchos) : nivelBase;
  const acercar = (px?: number) => irA(Math.max(anchos[nivel + 1], base), px);
  const alejar = () => irA(nivel - 1 <= nivelBase || anchos[nivel - 1] <= base ? null : anchos[nivel - 1]);

  const unaSola = series.length === 1;
  const conNumeros = unaSola && (nivel > 1 || (nivel === 1 && ancho >= 40));
  const valores = carriles.flatMap((c) => c.puntos.flatMap((p) => series.map((s) => p.valores[s.id])));
  const max = Math.max(...valores);
  const min = desdeCero ? 0 : Math.min(...valores);
  const indice = new Map(columnas.map((c, i) => [c.id, i]));
  const x = (p: PuntoTiempo) => (((indice.get(p.partidoId) ?? 0) + 0.5) / columnas.length) * 100;
  const y = (v: number) => (1 - (max === min ? 0.5 : (v - min) / (max - min))) * 100;
  const colorDe = (s: Serie, c: Carril) => (activo === undefined || c.id === activo ? s.color : GRIS);
  const leer = (p: PuntoTiempo) => series.map((s) => `${s.nombre} ${formato(p.valores[s.id])}`).join(', ');

  const apariciones = carriles.flatMap((c) => c.puntos.filter((p) => p.partidoId === elegido).map((punto) => ({ carril: c, punto })));
  const partido = apariciones[0]?.punto;

  return (
    <section aria-label={titulo} className="flex min-h-0 min-w-0 flex-1 flex-col rounded-2xl border border-slate-200 bg-white pt-1 shadow-card">
      <div className="flex shrink-0 items-center gap-2 pl-4 pr-1">
        <div className="min-w-0 flex-1">
          <h2 className="truncate text-sm font-semibold text-slate-900 sm:text-base">{titulo}</h2>
          <p className="line-clamp-2 text-xs text-slate-600" title={bajada}>{bajada}</p>
        </div>
        <div role="group" aria-label="Zoom" className="flex shrink-0 items-center">
          <button type="button" aria-label="Alejar" disabled={!ampliado} onClick={alejar} className={BOTON_ZOOM}>
            <MagnifyingGlassMinusIcon className="h-5 w-5" aria-hidden="true" />
          </button>
          <span role="status" className="w-14 text-center text-2xs font-semibold text-slate-600">{NIVEL_LABEL[nivel]}</span>
          <button type="button" aria-label="Acercar" disabled={nivel >= anchos.length - 1} onClick={() => acercar()} className={BOTON_ZOOM}>
            <MagnifyingGlassPlusIcon className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>
      </div>
      <div ref={refCaja} className="mx-2 mb-1 flex min-h-0 flex-1 overflow-auto overscroll-x-contain [touch-action:pan-x_pan-y]">
        <div className="relative flex h-max min-h-full shrink-0 flex-col" style={{ width: ampliado ? columnas.length * ancho : '100%' }}>
          <div aria-hidden="true" className="sticky top-0 z-20 h-5 shrink-0 bg-white text-2xs font-semibold text-slate-600">
            {rotulosDeMes(columnas, ancho).map((r) => (
              <span key={r.id} className="absolute whitespace-nowrap pl-1" style={{ left: r.x }}>{r.texto}</span>
            ))}
          </div>
          {carriles.map((c) => {
            const ultimo = c.puntos[c.puntos.length - 1];
            return (
              <div key={c.id} role="group" aria-label={c.nombre} className="relative flex flex-1 flex-col border-t border-slate-200" style={{ minHeight: ALTO_CARRIL[nivel] }}>
                <p className="pointer-events-none sticky left-0 z-10 h-4 w-max max-w-[16rem] shrink-0 truncate px-1 text-2xs leading-4 text-slate-600 sm:max-w-md sm:text-xs">
                  <span className={c.id === activo ? 'font-bold text-brand-700' : 'font-semibold text-slate-800'}>{c.nombre}</span>
                  {c.nota ? ` · ${c.nota}` : ''}
                </p>
                <div className="relative min-h-0 flex-1">
                  <div className={`absolute inset-x-0 ${altoCarril < 64 && nivel === 0 ? 'bottom-0.5 top-0' : `bottom-1.5 ${unaSola ? 'top-5' : 'top-1.5'}`}`}>
                    {nivel > 0 ? c.puntos.map((p) => (
                      <span key={p.partidoId} aria-hidden="true" className="absolute -inset-y-1.5 w-px bg-slate-200" style={{ left: `${x(p)}%` }} />
                    )) : null}
                    <svg aria-hidden="true" viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 h-full w-full overflow-visible">
                      {series.map((s) => (
                        <polyline
                          key={s.id}
                          points={c.puntos.map((p) => `${x(p)},${y(p.valores[s.id])}`).join(' ')}
                          fill="none" stroke={colorDe(s, c)} strokeWidth={2} strokeLinejoin="round" vectorEffect="non-scaling-stroke"
                          strokeDasharray={s.punteada ? '5 3' : undefined}
                        />
                      ))}
                    </svg>
                    {c.puntos.map((p) => series.map((s) => (
                      <span key={`${p.partidoId}${s.id}`} aria-hidden="true" className="absolute" style={{ left: `${x(p)}%`, top: `${y(p.valores[s.id])}%` }}>
                        {/* Con un solo partido no hay línea que mostrar: el punto queda siempre. */}
                        {nivel > 0 || c.puntos.length === 1 ? (
                          <span className="absolute h-2 w-2 -translate-x-1/2 -translate-y-1/2 rounded-full ring-2 ring-white" style={{ backgroundColor: colorDe(s, c) }} />
                        ) : null}
                        {conNumeros ? (
                          <span className="absolute bottom-1.5 -translate-x-1/2 text-2xs font-semibold tabular-nums text-slate-700">{formato(p.valores[s.id])}</span>
                        ) : p === ultimo && unaSola && altoCarril >= 64 ? (
                          <span className={`absolute bottom-1.5 text-2xs font-semibold tabular-nums text-slate-700 ${x(p) > 50 ? 'right-0 translate-x-1' : 'left-0 -translate-x-1'}`}>{formato(p.valores[s.id])}</span>
                        ) : null}
                      </span>
                    )))}
                  </div>
                  {nivel > 0 ? c.puntos.map((p) => (
                    <button
                      key={p.partidoId}
                      type="button"
                      aria-haspopup="dialog"
                      aria-label={`${p.titulo}, ${p.momento.toLocaleDateString('es-AR')}: ${leer(p)}`}
                      title={`${p.titulo} · ${fechaCorta(p.momento)}\n${leer(p)}`}
                      onClick={(e) => {
                        tocado.current = e.currentTarget;
                        setElegido(p.partidoId);
                      }}
                      className="absolute inset-y-0 -translate-x-1/2 rounded-md hover:bg-slate-900/5"
                      style={{ left: `${x(p)}%`, width: Math.min(ancho, 64) }}
                    />
                  )) : (
                    // Alejado no hay partidos para tocar: tocar la línea acerca esa parte. Con teclado está «Acercar».
                    <button
                      type="button"
                      tabIndex={-1}
                      aria-hidden="true"
                      onClick={(e) => acercar(e.clientX - e.currentTarget.getBoundingClientRect().left)}
                      className="absolute inset-0 cursor-zoom-in"
                    />
                  )}
                </div>
                {nivel > 1 ? (
                  <div className="relative shrink-0" style={{ height: ALTO_FICHA[nivel as 2 | 3] }}>
                    {c.puntos.map((p) => (
                      <div key={p.partidoId} className="absolute inset-y-0 -translate-x-1/2 overflow-hidden px-1.5" style={{ left: `${x(p)}%`, width: ancho }}>
                        <p className="truncate text-center text-2xs text-slate-600" title={p.titulo}>
                          <span className="font-semibold text-slate-800">{fechaCorta(p.momento)}</span> · {p.titulo}
                        </p>
                        {nivel === 3 && p.sets.length ? (
                          <div className="flex justify-center"><TablaSets sets={p.sets} titulo={p.titulo} /></div>
                        ) : unaSola ? (
                          <p className="truncate text-center text-2xs font-semibold tabular-nums text-slate-800">{activo === undefined ? leer(p) : p.detalle}</p>
                        ) : (
                          <p className="flex justify-center gap-2 text-2xs font-semibold tabular-nums text-slate-800">
                            {series.map((s) => (
                              <span key={s.id} className="inline-flex items-center gap-1">
                                <span aria-hidden="true" className="h-2 w-2 rounded-full" style={{ backgroundColor: s.color }} />
                                <span className="sr-only">{s.nombre}</span>{formato(p.valores[s.id])}
                              </span>
                            ))}
                          </p>
                        )}
                        {nivel === 3 && !p.sets.length ? <p className="mt-1 text-center text-2xs text-slate-600">Sin detalle por set</p> : null}
                      </div>
                    ))}
                  </div>
                ) : null}
              </div>
            );
          })}
        </div>
      </div>
      <Overlay
        isOpen={Boolean(partido)}
        onClose={() => {
          setElegido(null);
          tocado.current?.focus({ preventScroll: true });
        }}
        presentacion="sheet"
        title={partido?.titulo}
        subtitle={partido?.momento.toLocaleDateString('es-AR', { day: 'numeric', month: 'long', year: 'numeric' })}
      >
        <dl className="space-y-3 text-sm">
          {apariciones.map(({ carril, punto }) => (
            <div key={carril.id}>
              <dt className="text-slate-600">{carril.nombre}</dt>
              <dd className="font-semibold tabular-nums text-slate-900">{punto.detalle}</dd>
            </div>
          ))}
        </dl>
        {partido?.sets.length ? <div className="mt-4 overflow-x-auto"><TablaSets sets={partido.sets} titulo={partido.titulo} /></div> : null}
        {partido ? (
          <Link to={`/partidos/${partido.partidoId}`} className="mt-4 flex min-h-11 items-center justify-center rounded-lg bg-brand-600 px-4 text-sm font-semibold text-white hover:bg-brand-700">
            Ver partido
          </Link>
        ) : null}
      </Overlay>
    </section>
  );
};

export default LineaTiempo;
