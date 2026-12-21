import React from 'react';
import { Link } from 'react-router-dom';
import { Select } from '../../../shared/components/ui';
import { useJugador } from '../../../app/providers/JugadorContext';

// Con una sola ficha no hay nada que elegir: se muestra el nombre como texto.
// Con varias, el selector tiene label visible asociado al control.
const PlayerSelector: React.FC<{ compacto?: boolean }> = ({ compacto = false }) => {
  const { jugadores, jugadorSeleccionado, seleccionarJugador } = useJugador();

  if (jugadores.length === 0) {
    return (
      <Link to="/mi-jugador/buscar" className="text-sm font-semibold text-brand-600 underline hover:text-brand-700">
        Buscar o crear mi jugador
      </Link>
    );
  }

  if (jugadores.length === 1) {
    return (
      <p className="min-w-0 truncate text-sm text-slate-700">
        <span className="text-slate-500">Jugando como </span>
        <span className="font-semibold">{jugadores[0].nombre}</span>
      </p>
    );
  }

  // Barra compacta (móvil): un select nativo de 44 px, sin label visible. 16 px de fuente en móvil
  // para que iOS no haga zoom al abrirlo.
  if (compacto) {
    return (
      <select
        id="player-selector"
        aria-label="Jugando como"
        value={jugadorSeleccionado?.id ?? ''}
        onChange={(e) => seleccionarJugador(e.target.value)}
        className="h-11 w-full min-w-0 truncate rounded-lg border border-slate-300 bg-white px-2 text-base font-semibold text-slate-800 focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/20 sm:text-sm"
      >
        <option value="">Seleccionar jugador</option>
        {jugadores.map((j) => (
          <option key={j.id} value={j.id}>
            {j.nombre}
          </option>
        ))}
      </select>
    );
  }

  const options = [
    { value: '', label: 'Seleccionar jugador' },
    ...jugadores.map((j) => ({ value: j.id, label: j.nombre })),
  ];

  return (
    <div className="block">
      <Select
        id="player-selector"
        label="Jugando como"
        value={jugadorSeleccionado?.id ?? ''}
        onChange={(e) => seleccionarJugador((e.target as HTMLSelectElement).value)}
        options={options}
      />
    </div>
  );
};

export default PlayerSelector;
