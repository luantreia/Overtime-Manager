import React, { useEffect, useState, useCallback } from 'react';
import PlayerDetails from '../components/PlayerDetails';
import PlayerTeams from '../components/PlayerTeams';
import ModalSolicitarIngreso from '../components/modals/ModalSolicitarIngreso';
import SolicitudModal from '../../../shared/components/SolicitudModal/SolicitudModal';
import ModalGestionAdministradoresEntidad from '../../../shared/components/modalGestionAdministradoresEntidad/ModalGestionAdministradoresEntidad';
import PlayerSolicitudesEdicion from '../components/PlayerSolicitudesEdicion';
import PlayerStats from '../components/PlayerStats';
import { updateJugador, getJugadores, generarInvitacion } from '../services/jugadorService';
import { getEquiposDelJugador, getRelacionesPorJugadorRaw } from '../services/jugadorEquipoService';
import { solicitarCrearContratoJugadorEquipo } from '../services/solicitudesJugadorEquipoService';
import { getResumenEstadisticasJugador } from '../../estadisticas/services/estadisticasService';
import { getUsuarioById, agregarAdminJugador, quitarAdminJugador, getAdminsJugador } from '../../auth/services/usersService';
import type { Jugador } from '../../../types';
import { useToast } from '../../../shared/components/Toast/ToastProvider';
import { useJugador } from '../../../app/providers/JugadorContext';
import { useAuth } from '../../../app/providers/AuthContext';

const PlayerProfilePage: React.FC = () => {
  const { addToast } = useToast();
  const [jugador, setJugador] = useState<Jugador | null>(null);
  const [loading, setLoading] = useState(false);
  const [equipos, setEquipos] = useState([] as any[]);
  const [contratosPorEquipo, setContratosPorEquipo] = useState<Record<string, any>>({});
  const [estadisticas, setEstadisticas] = useState<Array<{ throws: number }>>([]);
  const [isAdminModalOpen, setIsAdminModalOpen] = useState(false);
  const [jugadoresAdministrados, setJugadoresAdministrados] = useState<Jugador[]>([]);
  const [invitacionLinks, setInvitacionLinks] = useState<Record<string, string>>({});
  const [generandoInvitacionId, setGenerandoInvitacionId] = useState<string | null>(null);

  // editar contrato modal (SolicitudModal) state
  const [isSolicitudEditOpen, setIsSolicitudEditOpen] = useState(false);
  const [solicitudEditContext, setSolicitudEditContext] = useState<any | undefined>(undefined);
  const [solicitudEditPrefillTipo, setSolicitudEditPrefillTipo] = useState<any | undefined>(undefined);
  const [solicitudEditPrefillDatos, setSolicitudEditPrefillDatos] = useState<Record<string, any> | undefined>(undefined);

  const { jugadorSeleccionado } = useJugador();
  const { user } = useAuth();

  // El perfil es siempre el del jugador de la cuenta (contexto). No se lee un id de la URL:
  // así no hay forma de pedir la ficha de otra persona desde esta pantalla.
  useEffect(() => {
    setJugador(jugadorSeleccionado ?? null);
    setLoading(false);
  }, [jugadorSeleccionado]);

  useEffect(() => {
    if (!jugador) return;
    let cancelled = false;
    const loadExtras = async () => {
      try {
        if (!jugador.id) {
          // jugador exists but lacks an id; nothing to load
          // eslint-disable-next-line no-console
          console.warn('Jugador sin id en PlayerProfilePage, se omiten cargas adicionales', jugador);
          return;
        }

        const [eqs, resumen, relacionesRaw] = await Promise.all([
          getEquiposDelJugador(jugador.id),
          getResumenEstadisticasJugador(jugador.id),
          getRelacionesPorJugadorRaw(jugador.id),
        ]);
        if (cancelled) return;
        setEquipos(eqs || []);
        // Build contratosPorEquipo map (prefer accepted relation per equipo)
        const map: Record<string, any> = {};
        (relacionesRaw || []).forEach((rel: any) => {
          const rawEquipo = (rel as any).equipo;
          let equipoId: string | undefined;
          if (!rawEquipo) return;
          if (typeof rawEquipo === 'string') equipoId = rawEquipo;
          else if (rawEquipo && rawEquipo._id) equipoId = rawEquipo._id;
          if (!equipoId) return;
          if (!map[equipoId]) map[equipoId] = rel;
          if (rel.estado === 'aceptado') map[equipoId] = rel;
        });
        setContratosPorEquipo(map);
        // El backend devuelve estadisticasPorPartido con throws/hits/outs/catches por partido.
        // Solo mapeamos lo que existe; no hay promedios ni efectividad por jugador en la respuesta.
        setEstadisticas((resumen?.estadisticasPorPartido ?? []).map((p: { throws?: number }) => ({ throws: p.throws ?? 0 })));
      } catch (err) {
        console.error('Error cargando datos adicionales del jugador', err);
      }
    };

    void loadExtras();
    return () => {
      cancelled = true;
    };
  }, [jugador]);

  useEffect(() => {
    let cancelled = false;
    const loadAdministrados = async () => {
      try {
        const todos = await getJugadores();
        if (!cancelled) setJugadoresAdministrados(todos.filter((j) => !j.perfilReclamado));
      } catch (err) {
        console.error('Error cargando jugadores administrados:', err);
      }
    };
    void loadAdministrados();
    return () => {
      cancelled = true;
    };
  }, []);

  const puedeInvitar = useCallback((j: Jugador) => {
    if (!user) return false;
    return user.rol === 'admin' || user.id === j.creadoPor || !!j.administradores?.includes(user.id);
  }, [user]);

  /**
   * El canje ahora vive en esta misma app (`/claim/:token`), no en el portal público. Se usa
   * el origen actual para no depender de una variable de entorno que puede quedar sin definir
   * y producir links rotos silenciosamente, como pasaba con REACT_APP_PUBLIC_SITE_URL vacía.
   */
  const BASE_CLAIM = process.env.REACT_APP_MANAGER_URL || window.location.origin;

  const handleGenerarInvitacion = useCallback(async (jugadorId: string) => {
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
  }, [BASE_CLAIM, addToast]);

  const refreshExtras = useCallback(async () => {
    if (!jugador?.id) return;
    try {
      const eqs = await getEquiposDelJugador(jugador.id);
      setEquipos(eqs || []);
    } catch (err) {
      // ignore
    }
  }, [jugador?.id]);

  // solicitar modal state
  const [isSolicitarOpen, setIsSolicitarOpen] = useState(false);
  const [initialEquipoToSolicitar, setInitialEquipoToSolicitar] = useState<string | undefined>(undefined);

  const openSolicitarModal = useCallback((equipoId?: string) => {
    setInitialEquipoToSolicitar(equipoId);
    setIsSolicitarOpen(true);
  }, []);

  const openEditarContratoModal = useCallback((equipoId: string) => {
    const rel = contratosPorEquipo[equipoId];
    if (!rel) return;
    const contratoId = rel._id;
    setSolicitudEditContext({ contexto: 'equipo', entidadId: contratoId });
    setSolicitudEditPrefillTipo('jugador-equipo-editar');
    setSolicitudEditPrefillDatos({
      rol: rel.rol,
      fechaInicio: rel.fechaInicio ?? rel.desde ?? undefined,
      fechaFin: rel.fechaFin ?? rel.hasta ?? undefined,
      estado: rel.estado === 'aceptado' ? 'activo' : rel.estado,
      contratoId: rel._id,
      jugadorId: rel.jugador && typeof rel.jugador === 'object' ? rel.jugador._id : rel.jugador,
      equipoId: (rel.equipo && typeof rel.equipo === 'object') ? rel.equipo._id : rel.equipo,
    });
    setIsSolicitudEditOpen(true);
  }, [contratosPorEquipo]);

  const handleSolicitarIngreso = useCallback(async (payload: { jugadorId: string; equipoId: string; fechaInicio?: string; fechaFin?: string; rol?: string }) => {
    try {
      await solicitarCrearContratoJugadorEquipo(payload);
      addToast({ type: 'success', title: 'Solicitud enviada', message: 'La solicitud será revisada por los administradores del equipo.' });
      await refreshExtras();
    } catch (err) {
      console.error('Error solicitando ingreso:', err);
      addToast({ type: 'error', title: 'Error', message: 'No pudimos enviar la solicitud.' });
      throw err;
    }
  }, [addToast, refreshExtras]);

  const handleSave = async (payload: Partial<Jugador>) => {
    if (!jugador) return;
    try {
      setLoading(true);
      const updated = await updateJugador(jugador.id, payload);
      setJugador(updated);
      addToast({ type: 'success', title: 'Guardado', message: 'Perfil actualizado' });
    } catch (err) {
      console.error(err);
      addToast({ type: 'error', title: 'Error', message: 'No se pudo actualizar el perfil' });
    } finally {
      setLoading(false);
    }
  };


  const refreshAdmins = async () => {
    if (!jugador) return;
    try {
      const adminsActualizados = await getAdminsJugador(jugador.id);
      const adminIds = adminsActualizados.map((a: any) => typeof a === 'string' ? a : a.id);
      setJugador({ ...jugador, administradores: adminIds });
    } catch (error) {
      console.error('Error refreshing admins:', error);
    }
  };

  const addAdminFunction = async (entityId: string, { email }: { email: string }) => {
    await agregarAdminJugador(entityId, email);
    await refreshAdmins();
    addToast({ type: 'success', title: 'Agregado', message: 'Administrador agregado' });
  };

    const getAdminsFunction = useCallback(async (entityId: string) => {
    try {
      // Get fresh admin IDs directly from backend
      const adminIds = await getAdminsJugador(entityId);

      if (!adminIds || adminIds.length === 0) {
        return { administradores: [] };
      }

      // Load user details for all admins
      const userPromises = adminIds.map(async (id: string) => {
        try {
          const user = await getUsuarioById(id);
          return {
            _id: id,
            nombre: user.nombre || 'Sin nombre',
            email: user.email || 'Sin email'
          };
        } catch (error) {
          return {
            _id: id,
            nombre: 'Usuario no encontrado',
            email: 'N/A'
          };
        }
      });

      const administradores = await Promise.all(userPromises);
      return { administradores };

    } catch (error) {
      console.error('Error in getAdminsFunction:', error);
      return { administradores: [] };
    }
  }, []);  const removeAdminFunction = async (entityId: string, adminId: string) => {
    await quitarAdminJugador(entityId, adminId);
    await refreshAdmins();
    addToast({ type: 'success', title: 'Quitado', message: 'Administrador removido' });
  };

  if (loading && !jugador) {
    return <div className="text-sm text-slate-500">Cargando jugador…</div>;
  }

  if (!jugador) {
    return (
      <div className="rounded-2xl border border-dashed border-slate-300 bg-white/70 px-6 py-12 text-center">
        <h2 className="text-lg font-semibold">Jugador no encontrado</h2>
        <p className="mt-2 text-sm text-slate-500">Seleccioná o buscá un jugador para ver su perfil.</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="lg:col-span-1">
          <PlayerDetails jugador={jugador} onSave={handleSave} />
          <div className="mt-4">
            <PlayerStats estadisticas={estadisticas} />
          </div>
        </div>

        <div className="lg:col-span-2 space-y-6">
          <div className="flex items-center justify-between">
            <h3 className="text-lg font-semibold">Acciones</h3>
            <div>
              <button
                type="button"
                onClick={() => openSolicitarModal(undefined)}
                className="rounded-lg bg-brand-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-brand-700"
              >
                Nueva solicitud de ingreso
              </button>
            </div>
          </div>

          {(() => {
            const filtered = equipos.filter((e) => {
              const rel = contratosPorEquipo?.[e.id];
              return rel && (rel.estado === 'aceptado' || rel.estado === 'baja');
            });
            return (
              <PlayerTeams jugador={jugador} equipos={filtered} contratosPorEquipo={contratosPorEquipo} onEditarContrato={openEditarContratoModal} />
            );
          })()}
          <PlayerSolicitudesEdicion jugadorId={jugador.id} administradores={jugador.administradores} />
          {puedeInvitar(jugador) && (
            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
              <div className="flex justify-between items-center mb-4">
                <h3 className="text-lg font-semibold">Administradores</h3>
                <button
                  onClick={() => setIsAdminModalOpen(true)}
                  className="rounded-lg bg-brand-600 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-brand-700"
                >
                  Gestionar
                </button>
              </div>
              <ModalGestionAdministradoresEntidad
                isOpen={isAdminModalOpen}
                onClose={() => setIsAdminModalOpen(false)}
                entityId={jugador.id}
                title="Administradores del Jugador"
                addFunction={addAdminFunction}
                getFunction={getAdminsFunction}
                removeFunction={removeAdminFunction}
              />
            </div>
          )}
          {jugadoresAdministrados.filter(puedeInvitar).length > 0 && (
            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
              <h3 className="text-lg font-semibold mb-4">Jugadores que administro</h3>
              <ul className="space-y-3">
                {jugadoresAdministrados.filter(puedeInvitar).map((j) => (
                  <li key={j.id} className="flex flex-col gap-2 rounded-lg border border-slate-100 p-3 sm:flex-row sm:items-center sm:justify-between">
                    <span className="text-sm font-medium">{j.nombre}</span>
                    <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                      {invitacionLinks[j.id] && (
                        <input
                          readOnly
                          value={invitacionLinks[j.id]}
                          onFocus={(e) => e.currentTarget.select()}
                          className="rounded-lg border border-slate-200 px-2 py-1 text-xs text-slate-600 sm:w-64"
                        />
                      )}
                      <button
                        type="button"
                        onClick={() => handleGenerarInvitacion(j.id)}
                        disabled={generandoInvitacionId === j.id}
                        className="rounded-lg bg-brand-600 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-brand-700 disabled:opacity-50"
                      >
                        {generandoInvitacionId === j.id ? 'Generando…' : invitacionLinks[j.id] ? 'Regenerar link' : 'Generar link de invitación'}
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </div>
      <ModalSolicitarIngreso
        jugadorId={jugador.id}
        initialEquipoId={initialEquipoToSolicitar}
        isOpen={isSolicitarOpen}
        onClose={() => setIsSolicitarOpen(false)}
        onSubmit={handleSolicitarIngreso}
      />
      {isSolicitudEditOpen && (
        <SolicitudModal
          isOpen={isSolicitudEditOpen}
          contexto={solicitudEditContext}
          onClose={() => setIsSolicitudEditOpen(false)}
          onSuccess={async () => {
            setIsSolicitudEditOpen(false);
            await refreshExtras();
          }}
          prefillTipo={solicitudEditPrefillTipo}
          prefillDatos={solicitudEditPrefillDatos}
        />
      )}
    </div>
  );
};

export default PlayerProfilePage;
