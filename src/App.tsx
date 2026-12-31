import { Routes, Route, Navigate, useLocation } from 'react-router-dom';
import DashboardPage from './features/dashboard/pages/DashboardPage';
import EquipoPage from './features/equipo/pages/EquipoPage';
import PlayerProfilePage from './features/jugadores/pages/PlayerProfilePage';
import TemporadasPage from './features/competencias/pages/TemporadasPage';
import PartidosPage from './features/partidos/pages/PartidosPage';
import PartidoDetallePage from './features/partidos/pages/PartidoDetallePage';
import EstadisticasPage from './features/estadisticas/pages/EstadisticasPage';
import EntrenamientosPage from './features/entrenamientos/pages/EntrenamientosPage';
import NotificacionesPage from './features/notificaciones/pages/NotificacionesPage';
import ArbitrosPage from './features/arbitraje/ArbitrosPage';
import PerfilPage from './features/perfil/pages/PerfilPage';
import LoginPage from './features/auth/pages/LoginPage';
import OlvidePasswordPage from './features/auth/pages/OlvidePasswordPage';
import ResetPasswordPage from './features/auth/pages/ResetPasswordPage';
import ClaimPage from './features/auth/pages/ClaimPage';
import BuscarMiJugadorPage from './features/mi-jugador/pages/BuscarMiJugadorPage';
import CrearMiJugadorPage from './features/mi-jugador/pages/CrearMiJugadorPage';
import PlazaExplorar from './features/lod/pages/PlazaExplorar';
import PlazaCrear from './features/lod/pages/PlazaCrear';
import PlazaLobby from './features/lod/pages/PlazaLobby';
import PlazaReportResult from './features/lod/pages/PlazaReportResult';
import CompetenciasLoDPage from './features/lod/pages/CompetenciasLoDPage';
import RankingLodPage from './features/lod/pages/RankingLodPage';
import ProtectedRoute from './app/routes/ProtectedRoute';
// auth not required here; routing uses `ProtectedRoute` to guard routes
import Navbar from './app/layout/Navbar';
import { FeatureFlagsProvider } from './shared/config/featureFlags';
import { EquipoProvider } from './app/providers/EquipoContext';

/**
 * Rutas que se muestran a pantalla completa, sin navbar.
 *
 * Quien abre un link de invitación todavía no tiene cuenta: mostrarle la navegación de la app
 * —con el selector de jugador y un "Iniciar sesión" que no puede usar— es ofrecerle todo lo que
 * justamente no puede hacer todavía. El login está por el mismo motivo.
 */
const RUTAS_SIN_CHROME = ['/login', '/claim'];

const App = () => {
  const { pathname } = useLocation();
  const pantallaCompleta = RUTAS_SIN_CHROME.some((ruta) => pathname === ruta || pathname.startsWith(`${ruta}/`));

  // EquipoProvider va dentro de JugadorProvider (index.tsx) y envuelve también el Navbar: el
  // contexto de jugador y equipo es uno solo, y sobrevive a la navegación.
  const rutas = (
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/olvide-password" element={<OlvidePasswordPage />} />
          <Route path="/reset-password/:token" element={<ResetPasswordPage />} />
          {/* Canje de invitaciones. Estaba en Overtime-Public, que no tiene sesión: el jugador
              creaba la cuenta ahí y quedaba parado en la app de los hinchas en vez de en la
              suya. Public conserva la ruta como redirección para las invitaciones ya enviadas. */}
          <Route path="/claim/:token" element={<ClaimPage />} />
          <Route
            path="/dashboard"
            element={
              <ProtectedRoute>
                <DashboardPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/equipo"
            element={
              <ProtectedRoute>
                <EquipoPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/jugadores"
            element={
              <ProtectedRoute>
                <PlayerProfilePage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/competencias"
            element={
              <ProtectedRoute>
                <TemporadasPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/partidos"
            element={
              <ProtectedRoute>
                <PartidosPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/partidos/:id"
            element={
              <ProtectedRoute>
                <PartidoDetallePage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/entrenamientos"
            element={
              <ProtectedRoute>
                <EntrenamientosPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/estadisticas"
            element={
              <ProtectedRoute>
                <EstadisticasPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/arbitros"
            element={
              <ProtectedRoute>
                <ArbitrosPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/notificaciones"
            element={
              <ProtectedRoute>
                <NotificacionesPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/perfil"
            element={
              <ProtectedRoute>
                <PerfilPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/mi-jugador/buscar"
            element={
              <ProtectedRoute>
                <BuscarMiJugadorPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/mi-jugador/crear"
            element={
              <ProtectedRoute>
                <CrearMiJugadorPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/plaza"
            element={
              <ProtectedRoute>
                <PlazaExplorar />
              </ProtectedRoute>
            }
          />
          <Route
            path="/plaza/crear"
            element={
              <ProtectedRoute>
                <PlazaCrear />
              </ProtectedRoute>
            }
          />
          <Route
            path="/plaza/lobby/:id"
            element={
              <ProtectedRoute>
                <PlazaLobby />
              </ProtectedRoute>
            }
          />
          <Route
            path="/plaza/lobby/:id/report"
            element={
              <ProtectedRoute>
                <PlazaReportResult />
              </ProtectedRoute>
            }
          />
          <Route
            path="/lod/competencias"
            element={
              <ProtectedRoute>
                <CompetenciasLoDPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/lod/ranking"
            element={
              <ProtectedRoute>
                <RankingLodPage />
              </ProtectedRoute>
            }
          />
          <Route path="*" element={<Navigate to="/dashboard" replace />} />
        </Routes>
  );

  if (pantallaCompleta) {
    return <FeatureFlagsProvider><EquipoProvider>{rutas}</EquipoProvider></FeatureFlagsProvider>;
  }

  return (
    <FeatureFlagsProvider>
    <EquipoProvider>
    <div className="flex min-h-dvh flex-col bg-slate-50 pb-[var(--alto-barra-inferior,0px)]">
      {/* El padding deja libre la barra inferior del celular; su alto lo publica BarraNavegacion. */}
      <Navbar />

      <main className="mx-auto flex w-full min-w-0 max-w-6xl flex-1 flex-col overflow-x-clip px-4 py-4 sm:px-6 sm:py-8">
        {rutas}
      </main>

      <footer className="hidden border-t border-slate-200 bg-white/60 py-4 sm:block">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 text-xs text-slate-500">
          <span>© {new Date().getFullYear()} Overtime Dodgeball</span>
          <span>Gestión diaria para managers y staff</span>
        </div>
      </footer>

    </div>
    </EquipoProvider>
    </FeatureFlagsProvider>
  );
};

export default App;
