import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Overlay } from 'overtime-kit';
import { columnasDe, type Carril } from '../utils/lineaTiempo';

interface Props {
  titulo: string;
  /** Qué partidos se están viendo: los filtros puestos, ya que su panel está cerrado. */
  bajada: string;
  carriles: Carril[];
  formato: (valor: number) => string;
  /** La escala arranca en cero (cantidades) o en el valor más bajo (rating). */
  desdeCero?: boolean;
  /** Carril cuyos datos se ven en el resto de la pantalla. */
  activo?: string;
}

const ANCHO_COLUMNA = 44;
const mes = (d: Date) => d.toLocaleDateString('es-AR', { month: 'short' }).replace('.', '');

/**
 * Los partidos en el tiempo, un carril por competencia. Todos los carriles comparten columnas y
 * escala, así se comparan entre sí, y se reparten el alto disponible; si son muchos, cada uno
 * conserva un mínimo y scrollea sólo el gráfico. Al tocar un partido se abre su detalle.
 */
const LineaTiempo = ({ titulo, bajada, carriles, formato, desdeCero = false, activo }: Props) => {
  const [elegido, setElegido] = useState<string | null>(null);
  const caja = useRef<HTMLDivElement>(null);
  const tocado = useRef<HTMLButtonElement | null>(null);
  const columnas = useMemo(() => columnasDe(carriles), [carriles]);
  const claveColumnas = columnas.map((c) => c.id).join();

  // Lo más nuevo está a la derecha: se arranca viéndolo, y también al girar el celular. El alto no
  // cuenta: cambia solo cuando el navegador esconde su barra.
  useEffect(() => {
    const nodo = caja.current;
    if (!nodo) return;
    let ancho = -1;
    const alFinal = () => {
      if (nodo.clientWidth === ancho) return;
      ancho = nodo.clientWidth;
      nodo.scrollLeft = nodo.scrollWidth;
    };
    alFinal();
    if (typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(alFinal);
    ro.observe(nodo);
    return () => ro.disconnect();
  }, [claveColumnas]);

  if (!columnas.length) return null;

  const valores = carriles.flatMap((c) => c.puntos.map((p) => p.valor));
  const max = Math.max(...valores);
  const min = desdeCero ? 0 : Math.min(...valores);
  const indice = new Map(columnas.map((c, i) => [c.id, i]));
  const x = (id: string) => (((indice.get(id) ?? 0) + 0.5) / columnas.length) * 100;
  const y = (v: number) => (1 - (max === min ? 0.5 : (v - min) / (max - min))) * 100;
  const resaltado = (c: Carril) => activo === undefined || c.id === activo;
  const apariciones = carriles.flatMap((c) => c.puntos.filter((p) => p.partidoId === elegido).map((punto) => ({ carril: c, punto })));
  const partido = apariciones[0]?.punto;

  return (
    <section aria-label={titulo} className="flex min-h-0 min-w-0 flex-1 flex-col rounded-2xl border border-slate-200 bg-white pt-3 shadow-card">
      <div className="shrink-0 px-4">
        <h2 className="text-sm font-semibold text-slate-900 sm:text-base">{titulo}</h2>
        <p className="truncate text-xs text-slate-600" title={bajada}>{bajada}</p>
      </div>
      <div ref={caja} className="mt-1 flex min-h-0 flex-1 overflow-auto rounded-b-2xl px-4">
        <div className="relative flex h-max min-h-full flex-1 flex-col" style={{ minWidth: columnas.length * ANCHO_COLUMNA }}>
          {partido ? (
            <span aria-hidden="true" className="absolute inset-y-0 -translate-x-1/2 bg-brand-50" style={{ left: `${x(partido.partidoId)}%`, width: ANCHO_COLUMNA }} />
          ) : null}
          <div aria-hidden="true" className="sticky top-0 z-20 h-5 shrink-0 bg-white text-2xs font-semibold text-slate-600">
            {columnas.filter((c) => c.cambiaMes).map((c) => (
              <span key={c.id} className="absolute -translate-x-1/2 whitespace-nowrap" style={{ left: `${x(c.id)}%` }}>
                {mes(c.momento)}{c.cambiaAnio ? ` ${String(c.momento.getFullYear()).slice(2)}` : ''}
              </span>
            ))}
          </div>
          {carriles.map((c) => (
            <div key={c.id} role="group" aria-label={c.nombre} className="relative min-h-[92px] flex-1 border-t border-slate-200">
              <p className="sticky left-0 inline-block max-w-[17rem] truncate pt-1 text-xs text-slate-600 sm:max-w-md">
                <span className={c.id === activo ? 'font-bold text-brand-700' : 'font-semibold text-slate-800'}>{c.nombre}</span>
                {c.nota ? ` · ${c.nota}` : ''}
              </p>
              {/* Los márgenes son medio botón: el punto más alto y el más bajo se tocan sin salirse del carril. */}
              <div className="absolute inset-x-0 bottom-[22px] top-11">
                <svg aria-hidden="true" viewBox="0 0 100 100" preserveAspectRatio="none" className={`absolute inset-0 h-full w-full overflow-visible ${resaltado(c) ? 'text-brand-600' : 'text-slate-400'}`}>
                  <polyline
                    points={c.puntos.map((p) => `${x(p.partidoId)},${y(p.valor)}`).join(' ')}
                    fill="none" stroke="currentColor" strokeWidth={2} vectorEffect="non-scaling-stroke"
                  />
                </svg>
                {c.puntos.map((p) => (
                  <button
                    key={p.partidoId}
                    type="button"
                    aria-haspopup="dialog"
                    aria-label={`${p.titulo}, ${p.momento.toLocaleDateString('es-AR')}: ${formato(p.valor)}`}
                    onClick={(e) => {
                      tocado.current = e.currentTarget;
                      setElegido(p.partidoId);
                    }}
                    className="absolute flex h-11 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-lg"
                    style={{ left: `${x(p.partidoId)}%`, top: `${y(p.valor)}%`, width: ANCHO_COLUMNA }}
                  >
                    <span className="absolute top-0 text-2xs font-semibold tabular-nums text-slate-700">{formato(p.valor)}</span>
                    <span className={`h-3 w-3 rounded-full border-2 border-white ring-1 ${
                      p.partidoId === elegido ? 'bg-slate-900 ring-slate-900' : resaltado(c) ? 'bg-brand-600 ring-brand-600' : 'bg-slate-500 ring-slate-500'
                    }`} />
                  </button>
                ))}
              </div>
            </div>
          ))}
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
