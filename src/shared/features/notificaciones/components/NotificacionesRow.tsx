// Piezas de una solicitud para NotificacionesTable (DataTable): estado, acciones y detalle.

import React from 'react';
import { Overlay } from 'overtime-kit';
import type { NotificacionesRowProps } from '../types/notificacionesTypes';
import { AprobarButton } from './AprobarButton';
import { motivoId, usePuedeResolver } from './usePuedeResolver';
import { useAuth } from '../../../../app/providers/AuthContext';
import { ResumenSolicitud, esCampoTecnico, humanizar, valorLegible } from './ResumenSolicitud';
import { SeleccionContrato, SeleccionLote } from './SeleccionAprobacion';

// Maps raw datosPropuestos keys to Spanish labels
const FIELD_LABELS: Record<string, string> = {
  nombre: 'Nombre', apellido: 'Apellido', email: 'Email',
  rol: 'Rol', numeroCamiseta: 'Número', posicion: 'Posición',
  equipoNombre: 'Equipo', jugadorNombre: 'Jugador',
  temporadaNombre: 'Temporada', competenciaNombre: 'Competencia',
  equipoId: 'Equipo (ID)', jugadorId: 'Jugador (ID)',
  temporadaId: 'Temporada (ID)', competenciaId: 'Competencia (ID)',
  faseId: 'Fase (ID)', partidoId: 'Partido (ID)',
  contratoId: 'Contrato (ID)', participacionId: 'Participación (ID)',
  jugadorTemporadaId: 'JugadorTemporada (ID)',
  divisionId: 'División', grupoId: 'Grupo',
  fechaInicio: 'Desde', fechaFin: 'Hasta', fecha: 'Fecha', hora: 'Hora',
  marcadorLocal: 'Local', marcadorVisitante: 'Visitante', resultado: 'Resultado',
  estado: 'Estado', mensaje: 'Mensaje', entidadTipo: 'Tipo entidad', entidadId: 'Entidad (ID)',
  descripcion: 'Descripción', sitioWeb: 'Sitio web', telefono: 'Teléfono',
  documentoTipo: 'Documento tipo', documentoNumero: 'Documento nro',
  fechaNacimiento: 'Nacimiento', puntos: 'Puntos', asistencias: 'Asistencias',
  rebotes: 'Rebotes', robos: 'Robos', bloqueos: 'Bloqueos', faltas: 'Faltas',
  observaciones: 'Observaciones',
  videoUrl: 'Video',
};

// ID fields that should be hidden when a matching *Nombre field exists
const REDUNDANT_ID_KEYS = new Set(['equipoId', 'jugadorId', 'temporadaId', 'competenciaId']);

function renderDatos(datos: Record<string, any>) {
  const keys = Object.keys(datos).filter(k => {
    // Skip internal/noise keys
    if (k === '__v' || k === '_id') return false;
    // Ids y listas de ids: no le dicen nada a quien aprueba (el contexto ya trae los nombres).
    if (esCampoTecnico(k, datos[k])) return false;
    // Skip raw ID if we have a name for it
    if (REDUNDANT_ID_KEYS.has(k)) {
      const nameKey = k.replace('Id', 'Nombre');
      if (datos[nameKey]) return false;
    }
    return true;
  });

  if (keys.length === 0) return <span className="text-muted text-xs">Sin datos adicionales</span>;

  return (
    <dl className="grid grid-cols-2 gap-x-4 gap-y-1.5 sm:grid-cols-3">
      {keys.map(k => {
        const raw = datos[k];
        let value: string;
        if (raw === null || raw === undefined) return null;
        if (typeof raw === 'boolean') value = raw ? 'Sí' : 'No';
        else if (typeof raw === 'object') value = JSON.stringify(raw);
        else {
          const s = String(raw);
          // Pretty-print ISO dates
          value = /^\d{4}-\d{2}-\d{2}T/.test(s)
            ? new Date(s).toLocaleString('es-ES', { dateStyle: 'medium', timeStyle: 'short' })
            : valorLegible(s);
        }
        return (
          <div key={k}>
            <dt className="text-2xs font-bold uppercase tracking-wide text-muted">
              {FIELD_LABELS[k] ?? humanizar(k)}
            </dt>
            <dd className="text-sm text-slate-800 truncate" title={value}>{value}</dd>
          </div>
        );
      })}
    </dl>
  );
}

export const formatearFechaSolicitud = (date: string | Date) => {
  try {
    return new Date(date).toLocaleString();
  } catch {
    return 'N/A';
  }
};

type Solicitud = NotificacionesRowProps['solicitud'];

/** Badge de estado con colores. */
export const EstadoSolicitud: React.FC<{ solicitud: Solicitud }> = ({ solicitud }) => {
  const baseClasses = 'rounded px-2 py-0.5 text-xs font-medium';
  switch (solicitud.estado) {
    case 'pendiente':
      return <span className={`${baseClasses} bg-amber-100 text-amber-800`}>Pendiente</span>;
    case 'aceptado':
      return <span className={`${baseClasses} bg-emerald-100 text-emerald-800`}>Aceptado</span>;
    case 'rechazado':
      return <span className={`${baseClasses} bg-rose-100 text-rose-800`}>Rechazado</span>;
    case 'cancelado':
      return <span className={`${baseClasses} bg-slate-100 text-slate-700`}>Cancelado</span>;
    default:
      return <span className={`${baseClasses} bg-slate-100 text-slate-700`}>{solicitud.estado}</span>;
  }
};

type AccionesProps = Pick<NotificacionesRowProps, 'solicitud' | 'rechazoEdit' | 'setRechazoEdit' | 'accionando' | 'onAprobar' | 'onRechazar' | 'onEditar' | 'canApprove'> & {
  onCancelar?: () => void;
};

/**
 * Aprobar / rechazar / editar / cancelar. Aprobar y Rechazar usan el mismo permiso por fila
 * (una sola consulta a /aprobadores). Si no puede resolver, Rechazar se ve deshabilitado con el
 * motivo enlazado. "Cancelar solicitud" es la acción del creador sobre una pendiente.
 */
const MOVIL_QUERY = '(max-width: 639px)'; // Debajo de `sm` de Tailwind.

/** true en pantallas chicas. Se actualiza si cambia el tamaño (rotar el teléfono, por ejemplo). */
function useEsMovil() {
  const [movil, setMovil] = React.useState(() =>
    typeof window !== 'undefined' && typeof window.matchMedia === 'function' && window.matchMedia(MOVIL_QUERY).matches,
  );
  React.useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return;
    const mq = window.matchMedia(MOVIL_QUERY);
    const alCambiar = () => setMovil(mq.matches);
    mq.addEventListener('change', alCambiar);
    return () => mq.removeEventListener('change', alCambiar);
  }, []);
  return movil;
}

export const AccionesSolicitud: React.FC<AccionesProps> = ({ solicitud, rechazoEdit, setRechazoEdit, accionando, onAprobar, onRechazar, onEditar, canApprove, onCancelar }) => {
  const esMovil = useEsMovil();
  const isRechazando = rechazoEdit?.id === solicitud._id;
  const isAccionando = accionando === solicitud._id;
  const permiso = usePuedeResolver(solicitud);
  const { user } = useAuth();

  const creador = typeof solicitud.creadoPor === 'string' ? solicitud.creadoPor : solicitud.creadoPor?._id;
  const esCreador = Boolean(user?.id) && creador === user?.id;
  const puedeCancelar = Boolean(onCancelar) && esCreador && solicitud.estado === 'pendiente';
  const puedeResolver = permiso.puede === true;
  const motivoVisible = canApprove !== false && solicitud.estado === 'pendiente' && permiso.puede === false && permiso.motivo;

  return (
    <div className="flex flex-wrap items-center gap-2">
      {/* Botón Aprobar - oculto sólo si canApprove es false */}
      {canApprove !== false && (
        <AprobarButton
          solicitud={solicitud}
          accionando={accionando}
          onAprobar={onAprobar}
          permiso={permiso}
        />
      )}

      {motivoVisible && (
        <span id={motivoId(solicitud._id)} className="max-w-[16rem] text-2xs leading-snug text-slate-500">
          {permiso.motivo}
        </span>
      )}

      {/* Botón Editar */}
      <button
        onClick={onEditar}
        disabled={solicitud.estado !== 'pendiente'}
        className="min-h-11 rounded border border-slate-200 px-4 text-sm font-semibold text-slate-700 hover:bg-slate-50 sm:min-h-0 sm:px-3 sm:py-1 sm:text-xs disabled:cursor-not-allowed disabled:opacity-50"
      >
        Editar
      </button>

      {/* Rechazar - oculto sólo si canApprove es false */}
      {canApprove !== false && (
        <>
          {/* En móvil el motivo va en una hoja (ver Overlay abajo); desde sm, en línea. */}
          {isRechazando && !esMovil ? (
            <div className="flex items-center gap-1">
              <input
                type="text"
                value={rechazoEdit?.motivo || ''}
                onChange={(e) => setRechazoEdit({ id: solicitud._id, motivo: e.target.value })}
                placeholder="Motivo"
                onFocus={(e) => e.currentTarget.scrollIntoView?.({ block: 'center', behavior: 'smooth' })}
                className="min-h-11 min-w-0 flex-1 rounded border border-slate-300 px-2 py-1 text-base sm:w-32 sm:flex-none sm:text-xs"
              />
              <button
                disabled={isAccionando || !puedeResolver || !rechazoEdit?.motivo?.trim()}
                onClick={onRechazar}
                className="min-h-11 rounded bg-rose-600 px-4 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:bg-rose-300 sm:min-h-0 sm:px-3 sm:py-1 sm:text-xs"
              >
                Confirmar
              </button>
              <button
                onClick={() => setRechazoEdit(null)}
                className="min-h-11 rounded border border-slate-200 px-4 text-sm font-semibold text-slate-700 hover:bg-slate-50 sm:min-h-0 sm:px-3 sm:py-1 sm:text-xs"
              >
                Cancelar
              </button>
            </div>
          ) : isRechazando ? null : (
            // Botón de rechazo inicial
            <button
              disabled={isAccionando || solicitud.estado !== 'pendiente' || !puedeResolver}
              aria-describedby={motivoVisible ? motivoId(solicitud._id) : undefined}
              onClick={() => setRechazoEdit({ id: solicitud._id, motivo: '' })}
              className="min-h-11 rounded bg-rose-600 px-4 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:bg-rose-300 sm:min-h-0 sm:px-3 sm:py-1 sm:text-xs"
            >
              Rechazar
            </button>
          )}
        </>
      )}

      {/* Rechazo en móvil: hoja inferior con el motivo. Foco al input al abrir; 16px; botones de 44px. */}
      <Overlay
        isOpen={isRechazando && esMovil}
        onClose={() => setRechazoEdit(null)}
        presentacion="sheet"
        size="sm"
        title="Motivo del rechazo"
        footer={
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setRechazoEdit(null)}
              className="min-h-11 flex-1 rounded-lg border border-slate-300 px-4 text-sm font-semibold text-slate-700 hover:bg-slate-50"
            >
              Cancelar
            </button>
            <button
              type="button"
              disabled={isAccionando || !puedeResolver || !rechazoEdit?.motivo?.trim()}
              onClick={onRechazar}
              className="min-h-11 flex-1 rounded-lg bg-rose-600 px-4 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:bg-rose-300"
            >
              Confirmar rechazo
            </button>
          </div>
        }
      >
        <label htmlFor={`motivo-rechazo-${solicitud._id}`} className="mb-2 block text-sm font-medium text-slate-700">
          Motivo
        </label>
        <input
          id={`motivo-rechazo-${solicitud._id}`}
          type="text"
          autoFocus
          value={rechazoEdit?.motivo || ''}
          onChange={(e) => setRechazoEdit({ id: solicitud._id, motivo: e.target.value })}
          placeholder="Por qué se rechaza"
          className="min-h-11 w-full rounded-lg border border-slate-300 px-3 py-2 text-base focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/20"
        />
      </Overlay>

      {/* Cancelar: el creador retira su propia solicitud pendiente (el backend lo permite sólo a él). */}
      {puedeCancelar && (
        <button
          type="button"
          disabled={isAccionando}
          onClick={onCancelar}
          className="min-h-11 rounded border border-slate-200 px-4 text-sm font-semibold text-slate-700 hover:bg-slate-50 sm:min-h-0 sm:px-3 sm:py-1 sm:text-xs disabled:cursor-not-allowed disabled:opacity-50"
        >
          Cancelar solicitud
        </button>
      )}
    </div>
  );
};

/** Lo que se ve al expandir una solicitud: quién la pidió, qué propone y, si la rechazaron, por qué. */
export const DetalleSolicitud: React.FC<{ solicitud: Solicitud }> = ({ solicitud }) => {
  return (
    <div className="space-y-3 rounded-xl border border-slate-200 bg-white p-4">
      <ResumenSolicitud solicitud={solicitud as any} />
      {solicitud.estado === 'pendiente' && (solicitud.tipo as string) === 'estadisticasJugadorSet-lote' && solicitud.entidad &&
      Array.isArray(solicitud.datosPropuestos?.statIds) ? (
        <SeleccionLote
          solicitudId={solicitud._id}
          setId={String(solicitud.entidad)}
          statIds={(solicitud.datosPropuestos.statIds as unknown[]).map(String)}
        />
      ) : null}
      {solicitud.estado === 'pendiente' && (solicitud.tipo as string) === 'jugador-equipo-editar' ? (
        <SeleccionContrato solicitudId={solicitud._id} datos={solicitud.datosPropuestos || {}} />
      ) : null}

      {/* Meta: quién pidió + doble confirmación */}
      <div className="flex flex-wrap items-start gap-x-6 gap-y-2 border-b border-slate-100 pb-3">
        <div>
          <p className="text-2xs font-bold uppercase tracking-wide text-muted">Solicitado por</p>
          {(() => {
            const cp = solicitud.creadoPor;
            if (typeof cp === 'object' && cp !== null) {
              return (
                <p className="text-sm font-medium text-slate-800">
                  {cp.nombre ?? '—'}
                  {cp.email && <span className="ml-1 text-xs text-muted">({cp.email})</span>}
                </p>
              );
            }
            return <p className="font-mono text-xs text-slate-500">{String(cp)}</p>;
          })()}
        </div>

        {solicitud.requiereDobleConfirmacion && (
          <div>
            <p className="text-2xs font-bold uppercase tracking-wide text-muted">Aprobaciones</p>
            <p className="text-sm font-medium text-slate-800">
              {solicitud.aceptadoPor?.length ?? 0}
              <span className="text-muted"> / 2</span>
              <span className="ml-2 rounded-full bg-amber-100 px-2 py-0.5 text-2xs font-bold text-amber-700">Doble confirmación</span>
            </p>
          </div>
        )}
      </div>

      {/* Datos propuestos — legibles */}
      <div>
        <p className="mb-2 text-2xs font-bold uppercase tracking-wide text-muted">Datos propuestos</p>
        {renderDatos(solicitud.datosPropuestos || {})}
      </div>

      {/* Motivo de rechazo */}
      {solicitud.estado === 'rechazado' && solicitud.motivoRechazo && (
        <div className="rounded-lg border border-rose-100 bg-rose-50 px-3 py-2">
          <p className="text-2xs font-bold uppercase tracking-wide text-rose-500 mb-0.5">Motivo de rechazo</p>
          <p className="text-sm text-rose-800">{solicitud.motivoRechazo}</p>
        </div>
      )}
    </div>
  );
};
