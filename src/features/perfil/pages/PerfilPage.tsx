import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../../app/providers/AuthContext';
import { actualizarUsuario, cambiarPassword } from '../services/usuarioService';
import { Input } from '../../../shared/components/ui';
import { useToast } from '../../../shared/components/Toast/ToastProvider';
import GestionSection from '../components/GestionSection';

/**
 * Dos bloques separados. "Mi cuenta" es personal: datos, contraseña y cerrar sesión (el único
 * "Cerrar sesión" de la página). "Gestión" aparece sólo si el usuario administra algo.
 */
const PerfilPage = () => {
  const { user, refreshProfile, logout } = useAuth();
  const { addToast } = useToast();
  const [nombre, setNombre] = useState(user?.nombre ?? '');
  const [email, setEmail] = useState(user?.email ?? '');
  const [feedback, setFeedback] = useState<string | null>(null);
  const [savingPerfil, setSavingPerfil] = useState(false);

  const [passwordActual, setPasswordActual] = useState('');
  const [passwordNueva, setPasswordNueva] = useState('');
  const [passwordFeedback, setPasswordFeedback] = useState<string | null>(null);
  const [savingPassword, setSavingPassword] = useState(false);

  const handlePerfilSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    try {
      setSavingPerfil(true);
      await actualizarUsuario({ nombre, email });
      await refreshProfile();
      setFeedback('Datos actualizados correctamente.');
      addToast({ type: 'success', title: 'Perfil actualizado', message: 'Tus datos se guardaron correctamente' });
    } catch (error) {
      console.error(error);
      setFeedback('No pudimos actualizar tu perfil.');
      addToast({ type: 'error', title: 'Error', message: 'No pudimos actualizar tu perfil' });
    } finally {
      setSavingPerfil(false);
    }
  };

  const handlePasswordSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    try {
      setSavingPassword(true);
      await cambiarPassword({ passwordActual, passwordNueva });
      setPasswordActual('');
      setPasswordNueva('');
      setPasswordFeedback('Contraseña actualizada correctamente.');
      addToast({ type: 'success', title: 'Contraseña actualizada', message: 'Se cambió tu contraseña' });
    } catch (error) {
      console.error(error);
      setPasswordFeedback('No pudimos cambiar la contraseña.');
      addToast({ type: 'error', title: 'Error', message: 'No pudimos cambiar la contraseña' });
    } finally {
      setSavingPassword(false);
    }
  };

  if (!user) {
    return (
      <div className="rounded-2xl border border-dashed border-slate-300 bg-white/70 px-6 py-12 text-center">
        <h1 className="text-xl font-semibold text-slate-900">Sesión no disponible</h1>
        <p className="mt-2 text-sm text-slate-500">Ingresá nuevamente para administrar tu perfil.</p>
      </div>
    );
  }

  return (
    <div className="space-y-10">
      <header>
        <h1 className="text-2xl font-semibold text-slate-900">Mi cuenta</h1>
        <p className="text-sm text-slate-500">Tus datos personales, tu contraseña y tu sesión.</p>
      </header>

      <section aria-labelledby="cuenta-titulo" className="space-y-6">
        <h2 id="cuenta-titulo" className="sr-only">Datos de la cuenta</h2>

        <section className="grid gap-6 md:grid-cols-2">
          <form className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-6 shadow-card" onSubmit={handlePerfilSubmit}>
            <h3 className="text-lg font-semibold text-slate-900">Datos personales</h3>
            <p className="mt-1 text-sm text-slate-500">Esta información se muestra en las áreas de gestión interna.</p>

            <div className="mt-4 space-y-4">
              <Input
                id="nombre"
                label="Nombre completo"
                type="text"
                value={nombre}
                onChange={(event) => setNombre((event.target as HTMLInputElement).value)}
                required
              />

              <Input
                id="email"
                label="Email"
                type="email"
                value={email}
                onChange={(event) => setEmail((event.target as HTMLInputElement).value)}
                required
              />
            </div>

            <div className="mt-4 flex min-w-0 flex-wrap items-center justify-between gap-3">
              {feedback ? <span className="min-w-0 text-sm text-slate-500">{feedback}</span> : null}
              <button
                type="submit"
                disabled={savingPerfil}
                className="min-h-11 rounded-lg bg-brand-600 px-4 text-sm font-semibold text-white transition hover:bg-brand-700 disabled:cursor-not-allowed disabled:bg-brand-400"
              >
                {savingPerfil ? 'Guardando…' : 'Guardar cambios'}
              </button>
            </div>
          </form>

          <form className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-6 shadow-card" onSubmit={handlePasswordSubmit}>
            <h3 className="text-lg font-semibold text-slate-900">Cambiar contraseña</h3>
            <p className="mt-1 text-sm text-slate-500">Usá una clave segura y distinta en cada temporada.</p>

            <div className="mt-4 space-y-4">
              <Input
                id="passwordActual"
                label="Contraseña actual"
                type="password"
                autoComplete="current-password"
                value={passwordActual}
                onChange={(event) => setPasswordActual((event.target as HTMLInputElement).value)}
                required
              />

              <Input
                id="passwordNueva"
                label="Nueva contraseña"
                type="password"
                autoComplete="new-password"
                value={passwordNueva}
                onChange={(event) => setPasswordNueva((event.target as HTMLInputElement).value)}
                required
              />
            </div>

            <div className="mt-4 flex min-w-0 flex-wrap items-center justify-between gap-3">
              {passwordFeedback ? <span className="min-w-0 text-sm text-slate-500">{passwordFeedback}</span> : null}
              <button
                type="submit"
                disabled={savingPassword}
                className="min-h-11 rounded-lg bg-slate-900 px-4 text-sm font-semibold text-white transition hover:bg-slate-700 disabled:cursor-not-allowed disabled:bg-slate-400"
              >
                {savingPassword ? 'Actualizando…' : 'Actualizar contraseña'}
              </button>
            </div>
          </form>
        </section>

        <div className="flex justify-end">
          <button
            type="button"
            onClick={logout}
            className="min-h-11 rounded-lg border border-slate-200 px-4 text-sm font-medium text-slate-600 transition hover:border-slate-300 hover:text-slate-900"
          >
            Cerrar sesión
          </button>
        </div>
      </section>

      <section aria-labelledby="otro-jugador-titulo" className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-6 shadow-card sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 id="otro-jugador-titulo" className="text-base font-semibold text-slate-900">Administrar otro jugador</h2>
          <p className="mt-1 text-sm text-slate-500">Por ejemplo, un hijo. Lo aprueba quien hoy maneja esa ficha.</p>
        </div>
        <Link
          to="/mi-jugador/buscar?para=otro"
          className="inline-flex min-h-11 shrink-0 items-center justify-center rounded-lg border border-slate-300 bg-white px-4 text-sm font-semibold text-slate-800 hover:bg-slate-50"
        >
          Pedir administrarlo
        </Link>
      </section>

      <GestionSection />
    </div>
  );
};

export default PerfilPage;
