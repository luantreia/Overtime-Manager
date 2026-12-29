import React, { useEffect, useState, useCallback } from 'react';
import PlayerDetails from '../components/PlayerDetails';
import PlayerTeams from '../components/PlayerTeams';
import ModalSolicitarIngreso from '../components/modals/ModalSolicitarIngreso';
import SolicitudModal from '../../../shared/components/SolicitudModal/SolicitudModal';
import PlayerSolicitudesEdicion from '../components/PlayerSolicitudesEdicion';
import { idsQueAdministran } from '../../../shared/features/solicitudes/aprobacionFichaje';
import PlayerStats from '../components/PlayerStats';
import { updateJugador } from '../services/jugadorService';
import { getEquiposDelJugador, getRelacionesPorJugadorRaw } from '../services/jugadorEquipoService';
import { solicitarCrearContratoJugadorEquipo } from '../services/solicitudesJugadorEquipoService';
import { getResumenEstadisticasJugador } from '../../estadisticas/services/estadisticasService';
import type { PartidoStat } from '../components/PlayerStats';
import type { Jugador } from '../../../types';
import { useToast } from '../../../shared/components/Toast/ToastProvider';
import { useJugador } from '../../../app/providers/JugadorContext';

const PlayerProfilePage: React.FC = () => {
  const { addToast } = useToast();
  const [jugador, setJugador] = useState<Jugador | null>(null);
  const [loading, setLoading] = useState(false);
  const [equipos, setEquipos] = useState([] as any[]);
  const [contratosPorEquipo, setContratosPorEquipo] = useState<Record<string, any>>({});
  const [estadisticas, setEstadisticas] = useState<PartidoStat[]>([]);

  // editar contrato modal (SolicitudModal) state
  const [isSolicitudEditOpen, setIsSolicitudEditOpen] = useState(false);
  const [solicitudEditContext, setSolicitudEditContext] = useState<any | undefined>(undefined);
  const [solicitudEditPrefillTipo, setSolicitudEditPrefillTipo] = useState<any | undefined>(undefined);
  const [solicitudEditPrefillDatos, setSolicitudEditPrefillDatos] = useState<Record<string, any> | undefined>(undefined);

  const { jugadorSeleccionado } = useJugador();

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
        // fecha y rival (nombre del partido, p.ej. "Osos vs Lobos") para que el eje no caiga a P1…Pn.
        setEstadisticas(
          (resumen?.estadisticasPorPartido ?? []).map((p: { throws?: number; fecha?: string | null; nombrePartido?: string | null }) => ({
            throws: p.throws ?? 0,
            fecha: p.fecha ?? null,
            rival: p.nombrePartido ?? null,
          })),
        );
      } catch (err) {
        console.error('Error cargando datos adicionales del jugador', err);
      }
    };

    void loadExtras();
    return () => {
      cancelled = true;
    };
  }, [jugador]);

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
        <div className="order-2 lg:order-none lg:col-span-1">
          <PlayerDetails jugador={jugador} onSave={handleSave} />
          <div className="mt-4">
            <PlayerStats estadisticas={estadisticas} />
          </div>
        </div>

        <div className="order-1 space-y-6 lg:order-none lg:col-span-2">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h3 className="text-lg font-semibold">Acciones</h3>
            <div>
              <button
                type="button"
                onClick={() => openSolicitarModal(undefined)}
                className="min-h-11 rounded-lg bg-brand-600 px-4 text-sm font-semibold text-white transition hover:bg-brand-700"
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
          <PlayerSolicitudesEdicion jugadorId={jugador.id} administradores={idsQueAdministran(jugador)} />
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
