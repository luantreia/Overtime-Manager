import React from 'react';
import { Link } from 'react-router-dom';
import { Select } from '../../../shared/components/ui';
import { useJugador } from '../../../app/providers/JugadorContext';

// Con una sola ficha no hay nada que elegir: se muestra el nombre como texto.
// Con varias, el selector tiene label visible asociado al control.
const PlayerSelector: React.FC = () => {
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
      <p className="text-sm text-slate-700">
        <span className="text-slate-500">Jugando como </span>
        <span className="font-semibold">{jugadores[0].nombre}</span>
      </p>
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
