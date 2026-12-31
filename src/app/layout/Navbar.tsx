import { useNavigate } from 'react-router-dom';
import {
  ArrowTrendingUpIcon,
  BellIcon,
  BoltIcon,
  ChartBarIcon,
  CalendarDaysIcon,
  FlagIcon,
  HomeIcon,
  IdentificationIcon,
  MapPinIcon,
  TrophyIcon,
  UserCircleIcon,
  ShieldCheckIcon,
} from '@heroicons/react/24/outline';
import BarraNavegacion from '../../shared/components/BarraNavegacion';
import { useAuth } from '../providers/AuthContext';
import ContextoJugador from './ContextoJugador';
import { usePendientesDelJugador } from '../hooks/usePendientesDelJugador';
import CampanaAvisos from '../../features/avisos/components/CampanaAvisos';
import AvisoEnVivo from '../../features/avisos/components/AvisoEnVivo';

export default function Navbar() {
  const { isAuthenticated, user, logout } = useAuth();
  const navigate = useNavigate();
  const pendientes = usePendientesDelJugador();

  return (
    <BarraNavegacion
      marca="OTM"
      nombre="Overtime Manager"
      bajada="Panel del jugador"
      inicio="/dashboard"
      arriba={<AvisoEnVivo />}
      // Siempre a la vista, para no operar sobre la persona o el equipo equivocados.
      contexto={
        isAuthenticated ? (
          <>
            <ContextoJugador />
            <CampanaAvisos />
          </>
        ) : null
      }
      principales={[
        { to: '/dashboard', label: 'Inicio', Icon: HomeIcon },
        { to: '/partidos', label: 'Partidos', Icon: CalendarDaysIcon },
        { to: '/entrenamientos', label: 'Entrenamientos', Icon: BoltIcon },
        { to: '/estadisticas', label: 'Estadísticas', Icon: ChartBarIcon },
      ]}
      secundarias={[
        {
          links: [
            { to: '/equipo', label: 'Equipo', Icon: ShieldCheckIcon },
            { to: '/jugadores', label: 'Ficha del jugador', Icon: IdentificationIcon },
            { to: '/competencias', label: 'Competencias', Icon: TrophyIcon },
            { to: '/arbitros', label: 'Árbitros', Icon: FlagIcon },
            { to: '/plaza', label: 'La Plaza', Icon: MapPinIcon },
            { to: '/lod/ranking', label: 'Mi ranking LoD', Icon: ArrowTrendingUpIcon },
            { to: '/lod/competencias', label: 'Competencias LoD', Icon: TrophyIcon },
            { to: '/notificaciones', label: 'Notificaciones', Icon: BellIcon, pendientes },
            { to: '/perfil', label: 'Perfil', Icon: UserCircleIcon },
          ],
        },
      ]}
      autenticado={isAuthenticated}
      cuenta={user?.nombre || user?.email}
      onSalir={() => {
        logout();
        navigate('/login');
      }}
    />
  );
}
