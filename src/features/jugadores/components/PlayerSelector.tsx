import { Link } from 'react-router-dom';
import { useJugador } from '../../../app/providers/JugadorContext';
import SelectorBarra from '../../../shared/components/SelectorBarra';

// Con una sola ficha no hay nada que elegir: se muestra el nombre como texto.
const PlayerSelector = () => {
  const { jugadores, jugadorSeleccionado, seleccionarJugador } = useJugador();

  if (jugadores.length === 0) {
    return (
      <Link to="/mi-jugador/buscar" className="min-w-0 text-sm font-semibold text-brand-600 underline hover:text-brand-700">
        Buscar o crear mi jugador
      </Link>
    );
  }

  if (jugadores.length === 1) {
    return (
      <p className="min-w-0 flex-1 truncate text-sm text-slate-700 lg:text-right">
        <span className="text-slate-500">Jugando como </span>
        <span className="font-semibold">{jugadores[0].nombre}</span>
      </p>
    );
  }

  return (
    <SelectorBarra
      etiqueta="Jugando como"
      valor={jugadorSeleccionado?.id ?? ''}
      texto={jugadorSeleccionado?.nombre ?? 'Seleccionar jugador'}
      opciones={jugadores.map((j) => ({ valor: j.id, texto: j.nombre }))}
      onCambiar={seleccionarJugador}
    />
  );
};

export default PlayerSelector;
