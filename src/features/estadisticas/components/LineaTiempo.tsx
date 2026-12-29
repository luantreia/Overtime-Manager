import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { columnasDe, type Carril } from '../utils/lineaTiempo';

interface Props {
  titulo: string;
  carriles: Carril[];
  formato: (valor: number) => string;
  /** La escala arranca en cero (cantidades) o en el valor más bajo (rating). */
  desdeCero?: boolean;
  /** Carril cuyos datos se ven en el resto de la pantalla. */
  activo?: string;
}

const ANCHO_COLUMNA = 44;
const ALTO = 88;
const MARGEN_ARRIBA = 28;
const MARGEN_ABAJO = 14;
const mes = (d: Date) => d.toLocaleDateString('es-AR', { month: 'short' }).replace('.', '');

/**
 * Los partidos en el tiempo, un carril por competencia. Todos los carriles comparten columnas y
 * escala, así se comparan entre sí. Al tocar un partido se marca en todos y se ve su detalle.
 */
const LineaTiempo = ({ titulo, carriles, formato, desdeCero = false, activo }: Props) => {
  const [elegido, setElegido] = useState<string | null>(null);
  const caja = useRef<HTMLDivElement>(null);
  const columnas = useMemo(() => columnasDe(carriles), [carriles]);
  const claveColumnas = columnas.map((c) => c.id).join();

  // Lo más nuevo está a la derecha: se arranca viéndolo.
  useEffect(() => {
    if (caja.current) caja.current.scrollLeft = caja.current.scrollWidth;
  }, [claveColumnas]);

  if (!columnas.length) return null;

  const valores = carriles.flatMap((c) => c.puntos.map((p) => p.valor));
  const max = Math.max(...valores);
  const min = desdeCero ? 0 : Math.min(...valores);
  const indice = new Map(columnas.map((c, i) => [c.id, i]));
  const x = (id: string) => (((indice.get(id) ?? 0) + 0.5) / columnas.length) * 100;
  const y = (v: number) => MARGEN_ARRIBA + (1 - (max === min ? 0.5 : (v - min) / (max - min))) * (ALTO - MARGEN_ARRIBA - MARGEN_ABAJO);
  const apariciones = carriles.flatMap((c) => c.puntos.filter((p) => p.partidoId === elegido).map((punto) => ({ carril: c, punto })));
  const partido = apariciones[0]?.punto;

  return (
    <section aria-label={titulo} className="min-w-0 rounded-2xl border border-slate-200 bg-white py-4 shadow-card">
      <h2 className="px-4 text-base font-semibold text-slate-900">{titulo}</h2>
      <div ref={caja} className="mt-3 overflow-x-auto px-4">
        <div className="relative" style={{ minWidth: columnas.length * ANCHO_COLUMNA }}>
          {partido ? (
            <span aria-hidden="true" className="absolute inset-y-0 -translate-x-1/2 bg-brand-50" style={{ left: `${x(partido.partidoId)}%`, width: ANCHO_COLUMNA }} />
          ) : null}
          <div aria-hidden="true" className="relative h-5 text-2xs font-semibold text-slate-600">
            {columnas.filter((c) => c.cambiaMes).map((c) => (
              <span key={c.id} className="absolute -translate-x-1/2 whitespace-nowrap" style={{ left: `${x(c.id)}%` }}>
                {mes(c.momento)}{c.cambiaAnio ? ` ${String(c.momento.getFullYear()).slice(2)}` : ''}
              </span>
            ))}
          </div>
          {carriles.map((c) => (
            <div key={c.id} role="group" aria-label={c.nombre} className="relative border-t border-slate-200 pt-1.5">
              <p className="sticky left-0 inline-block max-w-[17rem] truncate text-xs text-slate-600 sm:max-w-md">
                <span className={c.id === activo ? 'font-bold text-brand-700' : 'font-semibold text-slate-800'}>{c.nombre}</span>
                {c.nota ? ` · ${c.nota}` : ''}
              </p>
              <div className="relative" style={{ height: ALTO }}>
                <svg aria-hidden="true" viewBox={`0 0 100 ${ALTO}`} preserveAspectRatio="none" className={`absolute inset-0 h-full w-full ${c.id === activo || activo === undefined ? 'text-brand-600' : 'text-slate-400'}`}>
                  <polyline
                    points={c.puntos.map((p) => `${x(p.partidoId)},${y(p.valor)}`).join(' ')}
                    fill="none" stroke="currentColor" strokeWidth={2} vectorEffect="non-scaling-stroke"
                  />
                </svg>
                {c.puntos.map((p) => (
                  <button
                    key={p.partidoId}
                    type="button"
                    aria-pressed={p.partidoId === elegido}
                    aria-label={`${p.titulo}, ${p.momento.toLocaleDateString('es-AR')}: ${formato(p.valor)}`}
                    onClick={() => setElegido((e) => (e === p.partidoId ? null : p.partidoId))}
                    className="absolute flex h-11 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-lg"
                    style={{ left: `${x(p.partidoId)}%`, top: y(p.valor), width: ANCHO_COLUMNA }}
                  >
                    <span className="absolute top-0 text-2xs font-semibold tabular-nums text-slate-700">{formato(p.valor)}</span>
                    <span className={`h-3 w-3 rounded-full border-2 border-white ring-1 ${
                      p.partidoId === elegido ? 'bg-slate-900 ring-slate-900' : c.id === activo || activo === undefined ? 'bg-brand-600 ring-brand-600' : 'bg-slate-500 ring-slate-500'
                    }`} />
                  </button>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
      <div aria-live="polite" className="mx-4 mt-2 border-t border-slate-200 pt-3 text-sm text-slate-600">
        {partido ? (
          <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1">
            <div className="min-w-0">
              <p className="font-semibold text-slate-900">
                {partido.titulo} <span className="font-normal text-slate-600">· {partido.momento.toLocaleDateString('es-AR', { day: 'numeric', month: 'short', year: 'numeric' })}</span>
              </p>
              {apariciones.map(({ carril, punto }) => (
                <p key={carril.id}>{carril.nombre}: {punto.detalle}</p>
              ))}
            </div>
            <Link to={`/partidos/${partido.partidoId}`} className="inline-flex min-h-11 items-center font-semibold text-brand-700 hover:underline">Ver partido ›</Link>
          </div>
        ) : 'Tocá un partido para ver el detalle.'}
      </div>
    </section>
  );
};

export default LineaTiempo;
