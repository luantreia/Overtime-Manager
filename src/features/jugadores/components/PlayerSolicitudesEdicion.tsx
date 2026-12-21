import React, { useEffect, useState, useCallback, useRef } from 'react';
import { getSolicitudesEdicion, actualizarSolicitudEdicion, cancelarSolicitudEdicion } from '../../../shared/features/solicitudes';
import { getEquipo } from '../../equipo/services/equipoService';
import { getUsuarioById, getAdminsEquipo } from '../../auth/services/usersService';
import type { Usuario } from '../../../types';
import type { ISolicitudEdicion } from '../../../shared/features/solicitudes/types/solicitudesEdicion';
import { useAuth } from '../../../app/providers/AuthContext';
import { getRelacionesPorJugadorRaw } from '../services/jugadorEquipoService';
import { useToast } from '../../../shared/components/Toast/ToastProvider';

// Interfaces específicas para los datos de las solicitudes
interface DatosCrearJugadorEquipo {
  jugadorId: string;
  equipoId: string;
  fechaInicio?: string;
  fechaFin?: string;
  rol?: string;
}

interface DatosEliminarJugadorEquipo {
  contratoId: string;
}

// removed unused union type

const getCreadoPorId = (creadoPor: ISolicitudEdicion['creadoPor']): string =>
  typeof creadoPor === 'string' ? creadoPor : creadoPor?._id ?? '';

interface Props {
  jugadorId: string;
  administradores?: string[];
}

const PlayerSolicitudesEdicion: React.FC<Props> = ({ jugadorId, administradores = [] }) => {
  const [solicitudes, setSolicitudes] = useState<ISolicitudEdicion[]>([]);
  const [loading, setLoading] = useState(false);
  const [nombresEquipos, setNombresEquipos] = useState<Map<string, string>>(new Map());
  const [usuariosCreadores, setUsuariosCreadores] = useState<Map<string, Usuario>>(new Map());
  const [adminsEquipos, setAdminsEquipos] = useState<Map<string, string[]>>(new Map());
  const { user } = useAuth();
  const { addToast } = useToast();
  const [contratoToEquipo, setContratoToEquipo] = useState<Map<string, string>>(new Map());

  const nombresEquiposRef = useRef(nombresEquipos);
  const usuariosCreadoresRef = useRef(usuariosCreadores);
  const adminsEquiposRef = useRef(adminsEquipos);

  useEffect(() => {
    nombresEquiposRef.current = nombresEquipos;
  }, [nombresEquipos]);

  useEffect(() => {
    usuariosCreadoresRef.current = usuariosCreadores;
  }, [usuariosCreadores]);

  useEffect(() => {
    adminsEquiposRef.current = adminsEquipos;
  }, [adminsEquipos]);

  const cargarNombresEquipos = useCallback(async (equipoIds: string[]) => {
    const actuales = nombresEquiposRef.current;
    const idsFaltantes = equipoIds.filter(id => !actuales.has(id));

    if (idsFaltantes.length === 0) {
      return;
    }

    const nuevosNombres = new Map(actuales);
    let huboCambios = false;

    for (const equipoId of idsFaltantes) {
      try {
        const equipo = await getEquipo(equipoId);
        nuevosNombres.set(equipoId, equipo.nombre);
      } catch (error) {
        console.error(`Error cargando equipo ${equipoId}:`, error);
        nuevosNombres.set(equipoId, `Equipo ${equipoId.slice(-6)}`);
      } finally {
        huboCambios = true;
      }
    }

    if (huboCambios) {
      nombresEquiposRef.current = nuevosNombres;
      setNombresEquipos(nuevosNombres);
    }
  }, []);

  const cargarUsuariosCreadores = useCallback(async (creadorIds: string[]) => {
    const actuales = usuariosCreadoresRef.current;
    const idsFaltantes = creadorIds.filter(id => !actuales.has(id) && id !== user?.id);

    if (idsFaltantes.length === 0) {
      return;
    }

    const nuevosUsuarios = new Map(actuales);
    let huboCambios = false;

    for (const creadorId of idsFaltantes) {
      try {
        const usuario = await getUsuarioById(creadorId);
        nuevosUsuarios.set(creadorId, usuario);
        huboCambios = true;
      } catch (error) {
        console.error(`Error cargando usuario ${creadorId}:`, error);
      }
    }

    if (huboCambios) {
      usuariosCreadoresRef.current = nuevosUsuarios;
      setUsuariosCreadores(nuevosUsuarios);
    }
  }, [user?.id]);

  const cargarAdminsEquipos = useCallback(async (equipoIds: string[]) => {
    const actuales = adminsEquiposRef.current;
    const idsFaltantes = equipoIds.filter(id => !actuales.has(id));

    if (idsFaltantes.length === 0) {
      return;
    }

    const nuevosAdmins = new Map(actuales);
    let huboCambios = false;

    for (const equipoId of idsFaltantes) {
      try {
        const admins = await getAdminsEquipo(equipoId);
        const adminIds = admins.map((a: any) => (typeof a === 'string' ? a : a.id));
        nuevosAdmins.set(equipoId, adminIds);
      } catch (error) {
        console.error(`Error cargando admins equipo ${equipoId}:`, error);
        nuevosAdmins.set(equipoId, []);
      } finally {
        huboCambios = true;
      }
    }

    if (huboCambios) {
      adminsEquiposRef.current = nuevosAdmins;
      setAdminsEquipos(nuevosAdmins);
    }
  }, []);

  const cargarSolicitudes = useCallback(async () => {
    try {
      setLoading(true);
      // Cargar todas las solicitudes pendientes (servicio central)
      const resp = await getSolicitudesEdicion({ estado: 'pendiente' });
      const todasPendientes = resp.solicitudes;

      // Obtener relaciones para este jugador para resolver contrato -> equipo
      const relaciones = await getRelacionesPorJugadorRaw(jugadorId);
      const mapaContratoAEquipo = new Map<string, string>();
      for (const r of relaciones) {
        const contratoId = r._id;
        const rawEquipo = (r as any).equipo;
        const equipoId = typeof rawEquipo === 'string' ? rawEquipo : rawEquipo?._id;
        if (contratoId && equipoId) {
          mapaContratoAEquipo.set(contratoId, equipoId);
        }
      }
      setContratoToEquipo(mapaContratoAEquipo);

      // Filtrar las que están relacionadas con este jugador
      const relacionadas = todasPendientes.filter(solicitud => {
        // Mostrar solicitudes creadas por este usuario (puede cancelar)
        if (getCreadoPorId(solicitud.creadoPor) === user?.id) {
          return true;
        }

        // Mostrar solicitudes que afectan a este jugador (como admin puede aprobar)
        if (solicitud.tipo === 'jugador-equipo-crear') {
          const datos = solicitud.datosPropuestos as unknown as DatosCrearJugadorEquipo;
          return datos.jugadorId === jugadorId;
        }

        if (solicitud.tipo === 'jugador-equipo-eliminar') {
          const datos = solicitud.datosPropuestos as unknown as DatosEliminarJugadorEquipo;
          // pertenece si el contrato corresponde a alguna relación del jugador
          return !!mapaContratoAEquipo.get(datos.contratoId);
        }

        if (solicitud.tipo === 'jugador-equipo-editar') {
          const contratoId = solicitud.entidad as string | undefined;
          return !!(contratoId && mapaContratoAEquipo.get(contratoId));
        }

        return false;
      });

      setSolicitudes(relacionadas);

      // Cargar nombres de equipos necesarios
      const equipoIds = relacionadas
        .map(s => {
          if (s.tipo === 'jugador-equipo-crear') {
            return (s.datosPropuestos as unknown as DatosCrearJugadorEquipo).equipoId;
          }
          if (s.tipo === 'jugador-equipo-eliminar') {
            const contratoId = (s.datosPropuestos as unknown as DatosEliminarJugadorEquipo).contratoId;
            return mapaContratoAEquipo.get(contratoId);
          }
          if (s.tipo === 'jugador-equipo-editar') {
            const contratoId = s.entidad as string | undefined;
            return contratoId ? mapaContratoAEquipo.get(contratoId) : undefined;
          }
          return undefined;
        })
        .filter((x): x is string => Boolean(x));

      if (equipoIds.length > 0) {
        await cargarNombresEquipos(equipoIds);
        await cargarAdminsEquipos(equipoIds);
      }

      // Cargar usuarios creadores
      const creadorIds = relacionadas
        .filter(s => getCreadoPorId(s.creadoPor) !== user?.id)
        .map(s => getCreadoPorId(s.creadoPor));

      if (creadorIds.length > 0) {
        await cargarUsuariosCreadores(creadorIds);
      }
    } catch (error) {
      console.error('Error cargando solicitudes:', error);
    } finally {
      setLoading(false);
    }
  }, [jugadorId, user?.id, cargarNombresEquipos, cargarUsuariosCreadores, cargarAdminsEquipos]);

  useEffect(() => {
    void cargarSolicitudes();
  }, [cargarSolicitudes]);

  // moved helpers above and memoized


  const getEstadoColor = (estado: string) => {
    switch (estado) {
      case 'pendiente': return 'bg-yellow-100 text-yellow-800';
      case 'aceptado': return 'bg-green-100 text-green-800';
      case 'rechazado': return 'bg-red-100 text-red-800';
      default: return 'bg-slate-100 text-slate-800';
    }
  };

  const getTipoLabel = (tipo: string) => {
    switch (tipo) {
      case 'jugador-equipo-crear': return 'Solicitar unirse a equipo';
      case 'jugador-equipo-eliminar': return 'Solicitar abandonar equipo';
      case 'jugador-equipo-editar': return 'Solicitar edición de vínculo';
      default: return tipo;
    }
  };

  const handleCancelar = async (solicitudId: string) => {
    try {
      await cancelarSolicitudEdicion(solicitudId);
      addToast({ type: 'success', title: 'Solicitud cancelada', message: 'La solicitud fue cancelada.' });
      // Recargar solicitudes
      await cargarSolicitudes();
    } catch (error) {
      console.error('Error cancelando solicitud:', error);
      addToast({ type: 'error', title: 'Error', message: 'No se pudo cancelar la solicitud.' });
    }
  };

  const handleAprobar = async (solicitudId: string) => {
    try {
      await actualizarSolicitudEdicion(solicitudId, { estado: 'aceptado' });
      addToast({ type: 'success', title: 'Solicitud aprobada', message: 'Se aplicarán los cambios correspondientes.' });
      // Recargar solicitudes
      await cargarSolicitudes();
    } catch (error) {
      console.error('Error aprobando solicitud:', error);
      addToast({ type: 'error', title: 'Error', message: 'No se pudo aprobar la solicitud.' });
    }
  };

  const handleRechazar = async (solicitudId: string, motivo: string = 'Rechazada') => {
    try {
      await actualizarSolicitudEdicion(solicitudId, { estado: 'rechazado', motivoRechazo: motivo });
      addToast({ type: 'success', title: 'Solicitud rechazada', message: 'La solicitud fue rechazada.' });
      // Recargar solicitudes
      await cargarSolicitudes();
    } catch (error) {
      console.error('Error rechazando solicitud:', error);
      addToast({ type: 'error', title: 'Error', message: 'No se pudo rechazar la solicitud.' });
    }
  };

  // Función para determinar qué acciones puede hacer el usuario con esta solicitud
  const getAccionesDisponibles = (solicitud: ISolicitudEdicion) => {
    const esSolicitante = getCreadoPorId(solicitud.creadoPor) === user?.id;
    const esAdminGlobal = user?.rol === 'admin';
    const esAdminJugadorActual = administradores.includes(user?.id || '');

    // Si el usuario creó la solicitud, solo puede cancelarla
    if (esSolicitante) {
      return { puedeCancelar: true, puedeAprobar: false, puedeRechazar: false };
    }

    // Para solicitudes de jugador-equipo-crear
    if (solicitud.tipo === 'jugador-equipo-crear') {
      const datos = solicitud.datosPropuestos as unknown as DatosCrearJugadorEquipo;
      const adminsEquipo = adminsEquipos.get(datos.equipoId) || [];
      const esAdminEquipoActual = adminsEquipo.includes(user?.id || '');

      // Determinar de qué lado se creó la solicitud
      const creadorId = getCreadoPorId(solicitud.creadoPor);
      const creadorEsAdminEquipo = adminsEquipo.includes(creadorId);
      const creadorEsAdminJugador = administradores.includes(creadorId);

      // Admin global siempre puede aprobar/rechazar
      if (esAdminGlobal) {
        return { puedeCancelar: false, puedeAprobar: true, puedeRechazar: true };
      }

      // Si la solicitud la creó un admin del equipo, debe aprobar un admin del jugador
      if (creadorEsAdminEquipo && esAdminJugadorActual) {
        return { puedeCancelar: false, puedeAprobar: true, puedeRechazar: true };
      }

      // Si la solicitud la creó un admin del jugador, debe aprobar un admin del equipo
      if (creadorEsAdminJugador && esAdminEquipoActual) {
        return { puedeCancelar: false, puedeAprobar: true, puedeRechazar: true };
      }
    }

    // Para solicitudes de jugador-equipo-eliminar o editar: cualquiera de los admin (jugador o equipo) o admin global
    if (solicitud.tipo === 'jugador-equipo-eliminar' || solicitud.tipo === 'jugador-equipo-editar') {
      const datos = solicitud.datosPropuestos as unknown as DatosEliminarJugadorEquipo;
      const contratoId = solicitud.tipo === 'jugador-equipo-eliminar' ? datos.contratoId : (solicitud.entidad as string | undefined);
      const equipoId = contratoId ? contratoToEquipo.get(contratoId) : undefined;
      const adminsEquipo = equipoId ? (adminsEquipos.get(equipoId) || []) : [];
      const esAdminEquipoActual = adminsEquipo.includes(user?.id || '');

      if (esAdminGlobal || esAdminEquipoActual || esAdminJugadorActual) {
        return { puedeCancelar: false, puedeAprobar: true, puedeRechazar: true };
      }
    }

    return { puedeCancelar: false, puedeAprobar: false, puedeRechazar: false };
  };

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
      <header className="mb-4">
        <h3 className="text-lg font-semibold">Solicitudes Pendientes</h3>
        <p className="text-sm text-slate-500">Solicitudes relacionadas con este jugador que requieren aprobación.</p>
      </header>

      {loading ? (
        <p className="text-sm text-slate-500">Cargando solicitudes…</p>
      ) : solicitudes.length === 0 ? (
        <p className="text-sm text-slate-500">No hay solicitudes pendientes relacionadas.</p>
      ) : (
        <ul className="space-y-3">
          {solicitudes.map((solicitud, index) => {
            const acciones = getAccionesDisponibles(solicitud);
            const esSolicitante = getCreadoPorId(solicitud.creadoPor) === user?.id;

            return (
              <li key={`${solicitud._id}-${index}`} className="flex items-start justify-between gap-3 p-3 border border-slate-100 rounded-lg">
                <div className="text-sm flex-1">
                  <div className="font-medium text-slate-900">{getTipoLabel(solicitud.tipo)}</div>
                  <div className="text-xs text-slate-500 mt-1">
                    {(() => {
                      const creadorInfo = (() => {
                        if (esSolicitante) {
                          return 'Enviada por ti';
                        }
                        const creadorId = getCreadoPorId(solicitud.creadoPor);
                        const userCreador = usuariosCreadores.get(creadorId);
                        if (userCreador) {
                          return `${userCreador.nombre} (${userCreador.email})`;
                        }
                        return `Usuario ${creadorId.slice(-6)}`; // fallback con últimos 6 chars
                      })();
                      return creadorInfo;
                    })()} | {solicitud.createdAt ? new Date(solicitud.createdAt).toLocaleString() : 'Fecha no disponible'}
                  </div>
                  {solicitud.datosPropuestos && (
                    <div className="text-xs text-muted mt-1">
                      {solicitud.tipo === 'jugador-equipo-crear' && (() => {
                        const datos = solicitud.datosPropuestos as unknown as DatosCrearJugadorEquipo;
                        const nombreEquipo = nombresEquipos.get(datos.equipoId) || `Equipo ${datos.equipoId.slice(-6)}`;
                        return (
                          <>
                            Equipo: {nombreEquipo}<br/>
                            {datos.fechaInicio && `Desde: ${new Date(datos.fechaInicio).toLocaleDateString()}`}<br/>
                            {datos.fechaFin && `Hasta: ${new Date(datos.fechaFin).toLocaleDateString()}`}
                          </>
                        );
                      })()}
                      {solicitud.tipo === 'jugador-equipo-eliminar' && (() => {
                        const datos = solicitud.datosPropuestos as unknown as DatosEliminarJugadorEquipo;
                        const equipoId = contratoToEquipo.get(datos.contratoId);
                        const nombreEquipo = equipoId ? (nombresEquipos.get(equipoId) || `Equipo ${equipoId.slice(-6)}`) : 'Equipo desconocido';
                        return (
                          <>
                            Equipo: {nombreEquipo}<br/>
                            Contrato: {datos.contratoId}
                          </>
                        );
                      })()}
                    </div>
                  )}
                </div>
                <div className="ml-4 flex items-center gap-2">
                  <span className={`inline-flex shrink-0 items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${getEstadoColor(solicitud.estado)}`}>
                    Pendiente
                  </span>
                  {(acciones.puedeCancelar || acciones.puedeAprobar || acciones.puedeRechazar) && (
                    <div className="flex flex-wrap gap-2">
                      {acciones.puedeCancelar && !acciones.puedeAprobar && !acciones.puedeRechazar ? (
                        <button
                          onClick={() => handleCancelar(solicitud._id)}
                          className="min-h-11 px-3 text-sm bg-slate-500 text-white rounded-lg hover:bg-slate-600"
                          title="Cancelar solicitud"
                        >
                          Cancelar
                        </button>
                      ) : (
                        <>
                          {acciones.puedeAprobar && (
                            <button
                              onClick={() => handleAprobar(solicitud._id)}
                              className="min-h-11 px-3 text-sm bg-green-500 text-white rounded-lg hover:bg-green-600"
                              title="Aprobar solicitud"
                            >
                              ✓
                            </button>
                          )}
                          {acciones.puedeRechazar && (
                            <button
                              onClick={() => handleRechazar(solicitud._id)}
                              className="min-h-11 px-3 text-sm bg-red-500 text-white rounded-lg hover:bg-red-600"
                              title="Rechazar solicitud"
                            >
                              ✗
                            </button>
                          )}
                        </>
                      )}
                    </div>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
};

export default PlayerSolicitudesEdicion;
