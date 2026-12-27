import { useState } from 'react';
import type { FormEvent, Ref } from 'react';
import type { JugadorBusqueda } from '../services/miJugadorService';

type Props = {
  jugador: JugadorBusqueda;
  /** `undefined` = todavía cargando; `null` = no se pudo cargar; `[]` = sin equipo. */
  equipos: string[] | null | undefined;
  /** 'mio': reclamar la ficha propia. 'otro': pedir administrar la de otra persona. */
  modo: 'mio' | 'otro';
  enviando: boolean;
  onEnviar: (jugador: JugadorBusqueda, motivo?: string) => void;
  refButton?: Ref<HTMLButtonElement>;
};

const textoEquipos = (equipos: string[] | null | undefined) => {
  if (equipos === undefined) return 'Cargando equipo…';
  if (equipos === null) return 'Equipo no disponible';
  if (equipos.length === 0) return 'Sin equipo actual';
  return `Equipo: ${equipos.join(', ')}`;
};

/**
 * Una fila de resultado. Reclamar una ficha libre es un clic; disputar una con dueño o pedir administrar
 * la de otra persona pide antes un motivo, que es lo que lee quien tiene que responder.
 */
const ResultadoJugador = ({ jugador, equipos, modo, enviando, onEnviar, refButton }: Props) => {
  const [abierto, setAbierto] = useState(false);
  const [motivo, setMotivo] = useState('');

  const pideMotivo = modo === 'otro' || jugador.perfilReclamado;
  const texto = modo === 'otro' ? 'Pedir administrarlo' : jugador.perfilReclamado ? 'Es mío' : 'Soy yo';
  const etiqueta =
    modo === 'otro'
      ? `Pedir administrar a ${jugador.nombre}`
      : jugador.perfilReclamado
      ? `Es mío: disputar el jugador ${jugador.nombre}`
      : `Soy yo: reclamar el jugador ${jugador.nombre}`;
  const idMotivo = `motivo-${jugador.id}`;

  const enviar = (evento: FormEvent) => {
    evento.preventDefault();
    if (motivo.trim()) onEnviar(jugador, motivo.trim());
  };

  return (
    <li className="rounded-xl border border-slate-200 bg-white px-4 py-3">
      <div className="flex items-center justify-between gap-3">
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
        {!abierto && (
          <button
            ref={refButton}
            type="button"
            onClick={() => (pideMotivo ? setAbierto(true) : onEnviar(jugador))}
            disabled={enviando}
            aria-label={etiqueta}
            className={`min-h-11 shrink-0 rounded-lg px-4 text-sm font-semibold disabled:cursor-not-allowed disabled:opacity-60 ${
              pideMotivo
                ? 'border border-slate-300 bg-white text-slate-800 hover:bg-slate-50'
                : 'bg-brand-500 text-white hover:bg-brand-400'
            }`}
          >
            {enviando ? 'Enviando…' : texto}
          </button>
        )}
      </div>

      {abierto && (
        <form onSubmit={enviar} className="mt-3 border-t border-slate-100 pt-3">
          <label htmlFor={idMotivo} className="block text-sm font-medium text-slate-700">
            {modo === 'otro' ? '¿Por qué querés administrarlo?' : '¿Por qué esta ficha es tuya?'}
          </label>
          <p className="mb-2 mt-1 text-sm text-slate-500">
            {modo === 'otro'
              ? 'Lo lee quien hoy maneja la ficha. El dueño no cambia.'
              : 'Lo lee el dueño actual, que responde primero. Si no contesta en 7 días o no está de acuerdo, decide Overtime.'}
          </p>
          <textarea
            id={idMotivo}
            autoFocus
            required
            rows={3}
            maxLength={500}
            value={motivo}
            onChange={(e) => setMotivo(e.target.value)}
            placeholder={modo === 'otro' ? 'Ej.: es mi hija y le manejo la cuenta' : 'Ej.: jugué en Lobos en 2024 con el número 7'}
            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-base text-slate-900 focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/30 sm:text-sm"
          />
          <div className="mt-2 flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setAbierto(false)}
              className="min-h-11 rounded-lg px-4 text-sm font-semibold text-slate-600 hover:bg-slate-50"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={enviando || !motivo.trim()}
              className="min-h-11 rounded-lg bg-brand-500 px-4 text-sm font-semibold text-white hover:bg-brand-400 disabled:cursor-not-allowed disabled:bg-brand-300"
            >
              {enviando ? 'Enviando…' : 'Enviar'}
            </button>
          </div>
        </form>
      )}
    </li>
  );
};

export default ResultadoJugador;
