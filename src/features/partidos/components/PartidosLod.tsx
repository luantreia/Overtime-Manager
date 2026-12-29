import { useMemo, useState } from 'react';
import EventoLodCard from '../../lod/components/EventoLodCard';
import { useLodJugador } from '../../lod/hooks/useLodJugador';
import { eventosLod, proximosLod, recientesLod, type EventoLod } from '../../lod/utils/lodJugador';

const VACIO = 'rounded-xl border border-dashed border-slate-200 px-4 py-6 text-sm text-slate-500';
const DE_ENTRADA = 10;

/** Partidos del jugador en La Plaza y en Competencias LoD. */
const PartidosLod = ({ jugadorId }: { jugadorId: string }) => {
  const { datos, cargando, error, recargar } = useLodJugador(jugadorId);
  const [verTodos, setVerTodos] = useState(false);
  const eventos = useMemo(() => eventosLod(datos), [datos]);
  const recientes = recientesLod(eventos);

  if (error) {
    return (
      <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-6 text-sm text-rose-700" role="alert">
        <p>No pudimos cargar tus partidos de LoD.</p>
        <button type="button" onClick={recargar} className="mt-3 inline-flex min-h-11 items-center rounded-lg bg-brand-600 px-4 text-sm font-semibold text-white hover:bg-brand-700">
          Reintentar
        </button>
      </div>
    );
  }

  const lista = (items: EventoLod[], vacio: string) =>
    cargando ? (
      <div role="status" className="h-[72px] animate-pulse rounded-xl bg-slate-200"><span className="sr-only">Cargando partidos…</span></div>
    ) : items.length ? (
      <div className="space-y-2">{items.map((e) => <EventoLodCard key={e.id} evento={e} />)}</div>
    ) : (
      <p className={VACIO}>{vacio}</p>
    );

  return (
    <section className="grid grid-cols-1 gap-6 lg:grid-cols-2">
      <div className="min-w-0 space-y-3">
        <h2 className="text-lg font-semibold text-slate-900">Próximos partidos</h2>
        {lista(proximosLod(eventos), 'No estás anotado en ningún partido de LoD. Sumate a uno en La Plaza.')}
      </div>
      <div className="min-w-0 space-y-3">
        <h2 className="text-lg font-semibold text-slate-900">Resultados recientes</h2>
        {lista(verTodos ? recientes : recientes.slice(0, DE_ENTRADA), 'Todavía no jugaste partidos de LoD.')}
        {recientes.length > DE_ENTRADA ? (
          <button
            type="button"
            onClick={() => setVerTodos((v) => !v)}
            aria-expanded={verTodos}
            className="flex min-h-11 w-full items-center justify-center rounded-xl border border-slate-200 bg-white px-4 text-sm font-semibold text-brand-700 hover:bg-slate-50"
          >
            {verTodos ? 'Ver menos' : `Ver todos (${recientes.length})`}
          </button>
        ) : null}
      </div>
    </section>
  );
};

export default PartidosLod;
