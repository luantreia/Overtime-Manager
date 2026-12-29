import { Link } from 'react-router-dom';
import { conSigno, RESULTADO_LABEL, type EventoLod } from '../utils/lodJugador';

/** Partido LoD o lobby de La Plaza en una fila. En LoD no hay nombre de equipos: se juega armando en el momento. */
const EventoLodCard = ({ evento: e }: { evento: EventoLod }) => (
  <Link
    to={e.to}
    className="flex min-h-[72px] w-full min-w-0 items-center gap-3 rounded-xl border border-slate-200 bg-white px-3 py-3 shadow-sm transition hover:shadow-md"
  >
    <span className="min-w-0 flex-1">
      <span className="block truncate text-xs text-muted">{e.fechaTexto} · {e.detalle}</span>
      <span className="mt-0.5 block truncate text-sm font-semibold text-slate-900">{e.titulo}</span>
    </span>
    <span className="flex shrink-0 flex-col items-end gap-0.5 whitespace-nowrap">
      {e.marcador ? <span className="text-lg font-bold tabular-nums text-slate-900">{e.marcador}</span> : null}
      <span className="text-xs font-semibold text-slate-600">
        {e.resultado
          ? `${RESULTADO_LABEL[e.resultado]}${e.delta !== null ? ` · ${conSigno(e.delta)}` : ''}`
          : e.cancelado ? 'Cancelado' : e.enJuego ? 'En juego' : e.cerrado ? 'Cerrado' : 'Próximo'}
      </span>
    </span>
  </Link>
);

export default EventoLodCard;
