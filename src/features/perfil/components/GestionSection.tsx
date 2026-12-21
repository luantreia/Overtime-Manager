import { useCallback, useEffect, useState } from 'react';
import { useAuth } from '../../../app/providers/AuthContext';
import { useToast } from '../../../shared/components/Toast/ToastProvider';
import SolicitudModal from '../../../shared/components/SolicitudModal/SolicitudModal';
import ModalGestionAdministradoresEntidad from '../../../shared/components/modalGestionAdministradoresEntidad/ModalGestionAdministradoresEntidad';
import { authFetch } from '../../../shared/utils/authFetch';
import { getJugadores, generarInvitacion } from '../../jugadores/services/jugadorService';
import { getUsuarioById, agregarAdminJugador, quitarAdminJugador, getAdminsJugador } from '../../auth/services/usersService';
import type { SolicitudEdicionTipo } from '../../../shared/features/solicitudes/types/solicitudesEdicion';
import type { Jugador } from '../../../types';
import { DT_URL, PARTIDO_URL, ROLES_PLANILLERO_PARTIDO } from '../appsUrls';

type Asignacion = { rol?: string };

/**
 * Todo lo que el usuario administra o puede operar en otras apps. Se muestra sólo si tiene algo
 * que gestionar: un usuario sin roles de gestión no ve esta sección.
 */
const GestionSection = () => {
  const { user } = useAuth();
  const { addToast } = useToast();

  const [cargando, setCargando] = useState(true);
  const [jugadoresCount, setJugadoresCount] = useState(0);
  const [equiposCount, setEquiposCount] = useState(0);
  const [tienePlanillero, setTienePlanillero] = useState(false);
  const [jugadoresAdministrados, setJugadoresAdministrados] = useState<Jugador[]>([]);

  const [invitacionLinks, setInvitacionLinks] = useState<Record<string, string>>({});
  const [generandoInvitacionId, setGenerandoInvitacionId] = useState<string | null>(null);
  const [adminsDe, setAdminsDe] = useState<Jugador | null>(null);

  const [solicitudAbierta, setSolicitudAbierta] = useState(false);
  const [prefillTipo, setPrefillTipo] = useState<SolicitudEdicionTipo | undefined>(undefined);
  const [prefillDatos, setPrefillDatos] = useState<Record<string, unknown>>({});

  const puedeAdministrar = useCallback(
    (j: Jugador) => {
      if (!user) return false;
      return user.rol === 'admin' || user.id === j.creadoPor || !!j.administradores?.includes(user.id);
    },
    [user]
  );

  const cargar = useCallback(async () => {
    const [jugadores, equipos, asignaciones, todos] = await Promise.allSettled([
      authFetch<unknown[]>('/jugadores/admin'),
      authFetch<unknown[]>('/equipos/admin'),
      authFetch<Asignacion[]>('/asignaciones-partido/mias'),
      getJugadores(),
    ]);
    setJugadoresCount(jugadores.status === 'fulfilled' && Array.isArray(jugadores.value) ? jugadores.value.length : 0);
    setEquiposCount(equipos.status === 'fulfilled' && Array.isArray(equipos.value) ? equipos.value.length : 0);
    setTienePlanillero(
      asignaciones.status === 'fulfilled' &&
        Array.isArray(asignaciones.value) &&
        asignaciones.value.some((a) => ROLES_PLANILLERO_PARTIDO.includes((a.rol ?? '') as (typeof ROLES_PLANILLERO_PARTIDO)[number]))
    );
    setJugadoresAdministrados(
      todos.status === 'fulfilled' ? todos.value.filter((j) => !j.perfilReclamado) : []
    );
    setCargando(false);
  }, []);

  useEffect(() => {
    if (user) void cargar();
  }, [user?.id, cargar]); // eslint-disable-line react-hooks/exhaustive-deps

  const lista = jugadoresAdministrados.filter(puedeAdministrar);
  const administraAlgo = jugadoresCount > 0 || equiposCount > 0 || tienePlanillero || lista.length > 0;

  // Base del link de invitación: el dominio de esta app (ver .env.example).
  const BASE_CLAIM = process.env.REACT_APP_MANAGER_URL || window.location.origin;

  const handleGenerarInvitacion = async (jugadorId: string) => {
    setGenerandoInvitacionId(jugadorId);
    try {
      const { token } = await generarInvitacion(jugadorId);
      const base = BASE_CLAIM.endsWith('/') ? BASE_CLAIM.slice(0, -1) : BASE_CLAIM;
      const url = `${base}/claim/${token}`;
      setInvitacionLinks((prev) => ({ ...prev, [jugadorId]: url }));
      try {
        await navigator.clipboard.writeText(url);
        addToast({ type: 'success', title: 'Link copiado', message: 'El link de invitación se copió al portapapeles' });
      } catch {
        addToast({ type: 'success', title: 'Link generado', message: url });
      }
    } catch (err) {
      console.error('Error generando invitación:', err);
      addToast({ type: 'error', title: 'Error', message: 'No se pudo generar el link de invitación' });
    } finally {
      setGenerandoInvitacionId(null);
    }
  };

  const abrirSolicitud = (tipo: SolicitudEdicionTipo) => {
    setPrefillTipo(tipo);
    setPrefillDatos(
      tipo === 'usuario-crear-jugador'
        ? { nombre: '', alias: '', fechaNacimiento: '', genero: '', nacionalidad: '' }
        : tipo === 'usuario-crear-equipo'
        ? { nombre: '', tipo: 'club', pais: '', descripcion: '', sitioWeb: '' }
        : {}
    );
    setSolicitudAbierta(true);
  };

  // Administradores de un jugador de la lista (no de la ficha abierta).
  const addAdmin = async (entityId: string, { email }: { email: string }) => {
    await agregarAdminJugador(entityId, email);
    addToast({ type: 'success', title: 'Agregado', message: 'Administrador agregado' });
  };
  const removeAdmin = async (entityId: string, adminId: string) => {
    await quitarAdminJugador(entityId, adminId);
    addToast({ type: 'success', title: 'Quitado', message: 'Administrador removido' });
  };
  const getAdmins = useCallback(async (entityId: string) => {
    try {
      const adminIds = await getAdminsJugador(entityId);
      if (!adminIds || adminIds.length === 0) return { administradores: [] };
      const administradores = await Promise.all(
        adminIds.map(async (id: string) => {
          try {
            const u = await getUsuarioById(id);
            return { _id: id, nombre: u.nombre || 'Sin nombre', email: u.email || 'Sin email' };
          } catch {
            return { _id: id, nombre: 'Usuario no encontrado', email: 'N/A' };
          }
        })
      );
      return { administradores };
    } catch (error) {
      console.error('Error cargando administradores:', error);
      return { administradores: [] };
    }
  }, []);

  if (cargando || !administraAlgo) return null;

  return (
    <section aria-labelledby="gestion-titulo" className="space-y-6">
      <div>
        <h2 id="gestion-titulo" className="text-lg font-semibold text-slate-900">Gestión</h2>
        <p className="text-sm text-slate-500">Lo que administrás en Overtime. Esto no es tu cuenta personal.</p>
      </div>

      {/* Accesos a otras apps: cada una pide iniciar sesión de nuevo. */}
      {(equiposCount > 0 || tienePlanillero) && (
        <div className="grid gap-4 md:grid-cols-2">
          {equiposCount > 0 && DT_URL && (
            <a
              href={DT_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="rounded-2xl border border-slate-200 bg-white p-5 shadow-card transition hover:border-brand-300"
            >
              <p className="font-semibold text-slate-900">Gestionar mis equipos</p>
              <p className="mt-1 text-sm text-slate-500">Plantel, entrenamientos y partidos de tus equipos.</p>
              <p className="mt-2 text-xs text-slate-500">Vas a tener que iniciar sesión en esa app.</p>
            </a>
          )}
          {tienePlanillero && PARTIDO_URL && (
            <a
              href={PARTIDO_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="rounded-2xl border border-slate-200 bg-white p-5 shadow-card transition hover:border-brand-300"
            >
              <p className="font-semibold text-slate-900">Control de partido</p>
              <p className="mt-1 text-sm text-slate-500">Cargá y controlá los partidos que tenés asignados.</p>
              <p className="mt-2 text-xs text-slate-500">Vas a tener que iniciar sesión en esa app.</p>
            </a>
          )}
        </div>
      )}

      <div className="grid gap-6 md:grid-cols-2">
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-card">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h3 className="text-base font-semibold text-slate-900">Mis jugadores</h3>
              <p className="mt-1 text-sm text-slate-500">Jugadores que administrás o creaste.</p>
            </div>
            <div className="shrink-0 text-2xl font-bold text-slate-900">{jugadoresCount}</div>
          </div>
          <button
            type="button"
            onClick={() => abrirSolicitud('usuario-crear-jugador')}
            className="mt-4 min-h-11 rounded-lg bg-brand-600 px-4 text-sm font-semibold text-white transition hover:bg-brand-700"
          >
            Agregar jugador
          </button>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-card">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h3 className="text-base font-semibold text-slate-900">Mis equipos</h3>
              <p className="mt-1 text-sm text-slate-500">Equipos que administrás o creaste.</p>
            </div>
            <div className="shrink-0 text-2xl font-bold text-slate-900">{equiposCount}</div>
          </div>
          <button
            type="button"
            onClick={() => abrirSolicitud('usuario-crear-equipo')}
            className="mt-4 min-h-11 rounded-lg bg-slate-900 px-4 text-sm font-semibold text-white transition hover:bg-slate-700"
          >
            Agregar equipo
          </button>
        </div>
      </div>

      {lista.length > 0 && (
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-card">
          <h3 className="mb-4 text-base font-semibold text-slate-900">Jugadores que administro</h3>
          <ul className="space-y-3">
            {lista.map((j) => (
              <li key={j.id} className="flex flex-col gap-2 rounded-lg border border-slate-100 p-3 sm:flex-row sm:items-center sm:justify-between">
                <span className="text-sm font-medium">{j.nombre}</span>
                <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                  {invitacionLinks[j.id] && (
                    <input
                      readOnly
                      aria-label={`Link de invitación de ${j.nombre}`}
                      value={invitacionLinks[j.id]}
                      onFocus={(e) => e.currentTarget.select()}
                      className="min-h-11 rounded-lg border border-slate-200 px-3 text-base sm:text-sm text-slate-600 sm:w-64"
                    />
                  )}
                  <button
                    type="button"
                    onClick={() => setAdminsDe(j)}
                    className="min-h-11 rounded-lg border border-slate-200 px-3 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                  >
                    Administradores
                  </button>
                  <button
                    type="button"
                    onClick={() => handleGenerarInvitacion(j.id)}
                    disabled={generandoInvitacionId === j.id}
                    className="min-h-11 rounded-lg bg-brand-600 px-3 text-sm font-semibold text-white transition hover:bg-brand-700 disabled:opacity-50"
                  >
                    {generandoInvitacionId === j.id ? 'Generando…' : invitacionLinks[j.id] ? 'Regenerar link' : 'Generar link de invitación'}
                  </button>
                </div>
              </li>
            ))}
          </ul>
        </div>
      )}

      {adminsDe && (
        <ModalGestionAdministradoresEntidad
          isOpen={!!adminsDe}
          onClose={() => setAdminsDe(null)}
          entityId={adminsDe.id}
          title={`Administradores de ${adminsDe.nombre}`}
          addFunction={addAdmin}
          getFunction={getAdmins}
          removeFunction={removeAdmin}
        />
      )}

      {solicitudAbierta && (
        <SolicitudModal
          isOpen={solicitudAbierta}
          contexto={{ contexto: 'usuario', entidadId: undefined }}
          onClose={() => {
            setSolicitudAbierta(false);
            setPrefillTipo(undefined);
            setPrefillDatos({});
          }}
          onSuccess={cargar}
          prefillTipo={prefillTipo}
          prefillDatos={prefillDatos}
        />
      )}
    </section>
  );
};

export default GestionSection;
