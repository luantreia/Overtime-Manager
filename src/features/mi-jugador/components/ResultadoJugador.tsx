import type { Ref } from 'react';
import type { JugadorBusqueda } from '../services/miJugadorService';

type Props = {
  jugador: JugadorBusqueda;
  /** `undefined` = todavía cargando; `null` = no se pudo cargar; `[]` = sin equipo. */
  equipos: string[] | null | undefined;
  reclamando: boolean;
  onSoyYo: (jugador: JugadorBusqueda) => void;
  refButton?: Ref<HTMLButtonElement>;
};

const textoEquipos = (equipos: string[] | null | undefined) => {
  if (equipos === undefined) return 'Cargando equipo…';
  if (equipos === null) return 'Equipo no disponible';
  if (equipos.length === 0) return 'Sin equipo actual';
  return `Equipo: ${equipos.join(', ')}`;
};

/** Una fila de resultado con su botón "Soy yo". Si ya está reclamado, el botón no se ofrece. */
const ResultadoJugador = ({ jugador, equipos, reclamando, onSoyYo, refButton }: Props) => (
  <li className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3">
    <div className="min-w-0">
      <p className="truncate font-semibold text-slate-900">
        {jugador.nombre}
        {jugador.alias ? <span className="font-normal text-slate-500"> · {jugador.alias}</span> : null}
      </p>
      <p className="text-sm text-slate-500">{textoEquipos(equipos)}</p>
      {jugador.perfilReclamado && (
        <p className="mt-1 inline-block rounded-md bg-amber-100 px-2 py-0.5 text-xs font-medium text-amber-800">
          Ya tiene dueño
        </p>
      )}
    </div>
    {!jugador.perfilReclamado && (
      <button
        ref={refButton}
        type="button"
        onClick={() => onSoyYo(jugador)}
        disabled={reclamando}
        aria-label={`Soy yo: reclamar el jugador ${jugador.nombre}`}
        className="min-h-11 shrink-0 rounded-lg bg-brand-500 px-4 text-sm font-semibold text-white hover:bg-brand-400 disabled:cursor-not-allowed disabled:bg-brand-300"
      >
        {reclamando ? 'Enviando…' : 'Soy yo'}
      </button>
    )}
  </li>
);

export default ResultadoJugador;
