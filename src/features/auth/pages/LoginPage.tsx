import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { AuthLayout, LoginForm } from 'overtime-kit';
import { useAuth } from '../../../app/providers/AuthContext';
import { useToast } from '../../../shared/components/Toast/ToastProvider';
import { PUBLIC_URL } from '../../perfil/appsUrls';

/** El formulario y el marco vienen de overtime-kit; acá sólo queda qué hace esta app al entrar. */
const LoginPage = () => {
  const { login, sessionMessage, isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const { addToast } = useToast();
  const origen = (location.state as { from?: { pathname?: string; search?: string } } | null)?.from;
  const from = origen?.pathname ? `${origen.pathname}${origen.search ?? ''}` : '/dashboard';
  // Una cuenta nueva no tiene jugador: si no venía de una pantalla puntual, empieza buscando su ficha.
  const volver = ['/', '/dashboard'].includes(from) ? '/mi-jugador/buscar' : from;

  const ingresar = (email: string, password: string) => login(email, password);

  // Ya tiene sesión (quizás abierta en otra app de Overtime).
  if (isAuthenticated) return <Navigate to={from} replace />;

  return (
    <AuthLayout
      marca="OT"
      titulo="Overtime Manager"
      subtitulo="Tu panel de jugador"
      // Manager no tiene registro propio: la cuenta se crea en Public, o al reclamar el perfil con el link del DT.
      pie={
        <p>
          ¿Todavía no tenés cuenta?{' '}
          <a href={`${PUBLIC_URL}/register?app=manager&volver=${encodeURIComponent(volver)}`} className="font-semibold text-brand-300 underline hover:text-brand-200">
            Crear una
          </a>
          . Si tu DT te pasó un link, entrá por ahí: ya te deja con tu perfil de jugador.
        </p>
      }
    >
      {sessionMessage && (
        <p role="status" className="mb-4 rounded-lg bg-amber-500/20 px-3 py-2 text-sm text-amber-50">
          {sessionMessage}
        </p>
      )}
      <LoginForm
        onSubmit={ingresar}
        onSuccess={() => {
          addToast({ type: 'success', title: 'Sesión iniciada', message: 'Bienvenido/a' });
          navigate(from, { replace: true });
        }}
        onError={(message) => addToast({ type: 'error', title: 'No se pudo iniciar sesión', message })}
        enlaceOlvide={
          <Link to="/olvide-password" className="underline hover:text-slate-100">
            Olvidé mi contraseña
          </Link>
        }
      />
    </AuthLayout>
  );
};

export default LoginPage;
