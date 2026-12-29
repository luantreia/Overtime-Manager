import { Link } from 'react-router-dom';
import { useReclamo } from '../hooks/useReclamo';
import EstadoReclamo from './EstadoReclamo';
import TengoLinkInvitacion from './TengoLinkInvitacion';

/** Estado de cuenta sin ningún jugador: dos caminos propios y el link de invitación del DT. */
const SinJugadorCTAs = () => {
  const { pendiente } = useReclamo();
  return (
  <section aria-labelledby="sin-jugador-titulo" className="flex flex-col items-center gap-6 px-4 py-10 text-center">
    <div>
      <h2 id="sin-jugador-titulo" className="text-lg font-semibold text-slate-900">
        Tu cuenta todavía no tiene jugador
      </h2>
      <p className="mt-2 text-sm text-slate-500">
        Si ya existís en Overtime, buscá tu ficha y reclamala. Si todavía no estás cargado, creá tu jugador.
      </p>
    </div>

    {pendiente && <EstadoReclamo {...pendiente} />}

    <div className="flex flex-col gap-3 sm:flex-row">
      <Link
        to="/mi-jugador/buscar"
        className="min-h-11 rounded-lg bg-brand-500 px-4 text-sm font-semibold text-white shadow-sm hover:bg-brand-400"
      >
        Buscar mi jugador
      </Link>
      <Link
        to="/mi-jugador/crear"
        className="min-h-11 rounded-lg border border-slate-300 bg-white px-4 text-sm font-semibold text-slate-800 hover:bg-slate-50"
      >
        Crear mi jugador
      </Link>
    </div>

    <TengoLinkInvitacion />
  </section>
  );
};

export default SinJugadorCTAs;
