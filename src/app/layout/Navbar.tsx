import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../providers/AuthContext';
import ContextoJugador from './ContextoJugador';
import { usePendientesDelJugador } from '../hooks/usePendientesDelJugador';
import CampanaAvisos from '../../features/avisos/components/CampanaAvisos';
import AvisoEnVivo from '../../features/avisos/components/AvisoEnVivo';

// Escritorio: estos links van en la barra superior. En móvil no hay menú aparte: todo está en
// la barra inferior (MobileTabBar), que también tiene "Más" con el resto de los destinos.
const links = [
  { to: '/dashboard', label: 'Dashboard' },
  { to: '/equipo', label: 'Equipo' },
  { to: '/jugadores', label: 'Ficha del jugador' },
  { to: '/competencias', label: 'Competencias' },
  { to: '/plaza', label: 'La Plaza' },
  { to: '/lod/competencias', label: 'Competencias LoD' },
  { to: '/partidos', label: 'Partidos' },
  { to: '/entrenamientos', label: 'Entrenamientos' },
  { to: '/estadisticas', label: 'Estadísticas' },
  { to: '/notificaciones', label: 'Notificaciones' },
  { to: '/perfil', label: 'Perfil' },
];

export default function Navbar() {
  const { isAuthenticated, logout } = useAuth();
  const navigate = useNavigate();
  const cerrarSesion = () => {
    logout();
    navigate('/login');
  };
  const pendientes = usePendientesDelJugador();

  const navLinkClass = ({ isActive }: { isActive: boolean }) =>
    `block rounded-lg px-3 py-2 transition-colors ${isActive ? 'bg-brand-100 text-brand-700' : 'hover:bg-slate-100'}`;

  return (
    <header className="min-w-0 overflow-x-clip border-b border-slate-200 bg-white/70 backdrop-blur">
      <AvisoEnVivo />

      {/* Móvil: una sola fila compacta (~60 px) con jugador, equipo y campana. No lleva logo: en
          360 px no entra junto a los selectores, y la barra inferior ya indica dónde estás. */}
      <div className="flex items-center gap-2 px-4 py-2 lg:hidden">
        <ContextoJugador compacto />
        {isAuthenticated ? (
          <div className="shrink-0">
            <CampanaAvisos />
          </div>
        ) : (
          <NavLink to="/login" className="shrink-0 rounded-lg px-3 py-2 text-sm font-semibold text-brand-600 transition hover:text-brand-700">
            Iniciar sesión
          </NavLink>
        )}
      </div>

      {/* Escritorio: marca, navegación y sesión en la barra superior. */}
      <div className="mx-auto hidden max-w-6xl items-center justify-between gap-4 px-6 py-4 lg:flex">
        <div className="flex items-center gap-3">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-500 font-bold text-white shadow shadow-brand-500/40">
            OTM
          </span>
          <div>
            <p className="text-sm font-semibold text-slate-900">Overtime Manager</p>
            <p className="text-xs text-slate-500">Panel de Jugadores y Representantes</p>
          </div>
        </div>

        <nav className="flex flex-1 items-center justify-center gap-2 text-sm font-medium text-slate-600">
          {links.map((l) => (
            <NavLink key={l.to} to={l.to} className={navLinkClass}>
              <span className="inline-flex items-center gap-2">
                {l.label}
                {l.to === '/notificaciones' && pendientes > 0 ? (
                  <span className="inline-flex min-w-[1.25rem] items-center justify-center rounded-full bg-brand-600 px-1.5 py-0.5 text-2xs font-semibold text-white">
                    {pendientes}
                  </span>
                ) : null}
              </span>
            </NavLink>
          ))}
        </nav>

        <div className="flex items-center gap-3">
          {isAuthenticated ? <CampanaAvisos /> : null}
          {isAuthenticated ? (
            <button
              type="button"
              onClick={cerrarSesion}
              className="rounded-lg px-3 py-2 text-sm font-semibold text-slate-600 transition hover:bg-slate-100 hover:text-slate-900"
            >
              Cerrar sesión
            </button>
          ) : (
            <NavLink to="/login" className="rounded-lg px-3 py-2 text-sm font-semibold text-brand-600 transition hover:text-brand-700">
              Iniciar sesión
            </NavLink>
          )}
        </div>
      </div>

      {/* Escritorio: contexto fijo (jugador y equipo activos), para no operar sobre la persona o el
          equipo equivocados. */}
      <div className="hidden border-t border-slate-100 px-6 py-2 lg:block">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4">
          <ContextoJugador />
        </div>
      </div>
    </header>
  );
}
