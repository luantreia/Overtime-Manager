import { useState } from 'react';
import { Link } from 'react-router-dom';
import Chips from './Chips';
import TotalesPorMetrica from './TotalesPorMetrica';
import { fechaVisible, sumarTotales, type PartidoUnificado } from '../utils/misPartidos';
import { conNumeros, destacados, JUEGO_LABEL, METRICAS_JUEGO, mostrarValor, type MetricaJuego } from '../utils/rendimiento';

const ENLACE = 'inline-flex min-h-[44px] items-center justify-center rounded-lg border border-slate-300 bg-white px-4 text-sm font-semibold text-slate-700 hover:bg-slate-50';

const Lista = ({ titulo, items }: { titulo: string; items: { fila: PartidoUnificado; valor?: string }[] }) => (
  <section aria-label={titulo} className="min-w-0 space-y-2">
    <h2 className="text-base font-semibold text-slate-900">{titulo}</h2>
    <ul className="divide-y divide-slate-200 rounded-2xl border border-slate-200 bg-white shadow-card">
      {items.map(({ fila, valor }) => (
        <li key={fila.id}>
          <Link to={`/partidos/${fila.id}`} className="flex min-h-[60px] items-center gap-3 px-4 py-2 hover:bg-slate-50">
            <span className="min-w-0 flex-1">
              <span className="block text-sm font-semibold text-slate-900 [overflow-wrap:anywhere]">{fila.nombre}</span>
              <span className="block text-xs text-slate-600">{[fechaVisible(fila.fecha, fila.fechaConfirmada), fila.competencia].filter(Boolean).join(' · ')}</span>
            </span>
            {valor ? <span className="shrink-0 text-xl font-semibold tabular-nums text-slate-900">{valor}</span> : null}
          </Link>
        </li>
      ))}
    </ul>
  </section>
);

interface Props {
  filas: PartidoUnificado[];
  filtros: string[];
  metrica: MetricaJuego;
  onMetrica: (m: MetricaJuego) => void;
  onCargar: () => void;
  ocupado: boolean;
}

/** Qué partidos explican los promedios. La lista completa está en Partidos. */
const PartidosDestacados = ({ filas, filtros, metrica, onMetrica, onCargar, ocupado }: Props) => {
  const [conLinea, setConLinea] = useState(false);
  const { mejores, flojos } = destacados(filas, metrica);
  const suman = conNumeros(filas);
  const sinSumar = filas.filter((f) => !f.totales);
  const conValor = (lista: typeof mejores) => lista.map(({ fila, valor }) => ({ fila, valor: mostrarValor(metrica, valor) }));

  return (
    <>
      <Chips etiqueta="Ordenar por" opciones={METRICAS_JUEGO.map((m) => ({ valor: m, texto: JUEGO_LABEL[m] }))} valor={metrica} onChange={onMetrica} />
      {mejores.length ? (
        <div className="grid grid-cols-[minmax(0,1fr)] gap-4 md:grid-cols-[repeat(2,minmax(0,1fr))]">
          <Lista titulo={flojos.length ? 'Tus mejores' : 'De mejor a peor'} items={conValor(mejores)} />
          {flojos.length ? <Lista titulo="Los más flojos" items={conValor(flojos)} /> : null}
        </div>
      ) : (
        <p className="rounded-2xl border border-dashed border-slate-200 bg-white px-4 py-8 text-center text-sm text-slate-600">
          Ninguno de estos partidos tiene datos de {JUEGO_LABEL[metrica].toLowerCase()}.
        </p>
      )}
      {sinSumar.length ? <Lista titulo={`Sin estadística del equipo (${sinSumar.length}): no suman`} items={sinSumar.map((fila) => ({ fila }))} /> : null}
      <div className="flex flex-wrap gap-2">
        {suman.length ? (
          <button type="button" aria-expanded={conLinea} onClick={() => setConLinea((v) => !v)} className={ENLACE}>
            {conLinea ? 'Ocultar línea de tiempo' : 'Ver línea de tiempo'}
          </button>
        ) : null}
        <button type="button" disabled={ocupado} onClick={onCargar} className={`${ENLACE} disabled:opacity-50`}>Cargar mis números</button>
        <Link to="/partidos" className={ENLACE}>Todos mis partidos</Link>
      </div>
      {conLinea && suman.length ? (
        <div className="flex h-[26rem] flex-col gap-2">
          <TotalesPorMetrica filas={suman} totales={sumarTotales(suman)} filtros={filtros} />
        </div>
      ) : null}
    </>
  );
};

export default PartidosDestacados;
