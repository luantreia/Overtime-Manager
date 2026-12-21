import { Navigate, useLocation } from 'react-router-dom';
import type { ReactNode } from 'react';
import { useAuth } from '../providers/AuthContext';

interface ProtectedRouteProps {
  children: ReactNode;
}

const ProtectedRoute = ({ children }: ProtectedRouteProps) => {
  const { isAuthenticated, loading, error, token, refreshProfile } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="flex h-dvh items-center justify-center bg-slate-900/90 text-white">
        <div className="flex flex-col items-center gap-3 rounded-xl bg-slate-800 px-8 py-6 shadow-lg shadow-slate-950/40">
          <span className="h-10 w-10 animate-spin rounded-full border-4 border-slate-400 border-t-transparent" />
          <p className="text-sm font-medium">Cargando sesión…</p>
        </div>
      </div>
    );
  }

  // Hay sesión guardada pero no se pudo cargar el perfil por red o servidor: no es un logout.
  // Se ofrece reintentar en vez de mandar al login.
  if (!isAuthenticated && token && error) {
    return (
      <div className="flex h-dvh items-center justify-center bg-slate-900/90 px-4 text-white">
        <div role="alert" className="flex w-full max-w-sm flex-col items-center gap-4 rounded-xl bg-slate-800 px-8 py-6 text-center shadow-lg shadow-slate-950/40">
          <p className="text-sm font-medium">{error}</p>
          <button
            type="button"
            onClick={() => void refreshProfile()}
            className="rounded-lg bg-brand-500 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-400"
          >
            Reintentar
          </button>
        </div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace state={{ from: location }} />;
  }

  return <>{children}</>;
};

export default ProtectedRoute;
