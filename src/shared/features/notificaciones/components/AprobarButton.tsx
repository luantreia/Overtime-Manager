// Botón de aprobar. El permiso lo resuelve la fila (usePuedeResolver) y lo recibe por prop,
// así Aprobar y Rechazar no piden /aprobadores dos veces.

import React from 'react';
import { useToast } from '../../../components/Toast/ToastProvider';
import type { ISolicitudEdicion } from '../../solicitudes/types/solicitudesEdicion';
import { useHaySeleccion } from './SeleccionAprobacion';
import { motivoId, type PermisoResolver } from './usePuedeResolver';

interface AprobarButtonProps {
  solicitud: ISolicitudEdicion;
  accionando: string | null;
  onAprobar: () => void;
  permiso: PermisoResolver;
  disabled?: boolean;
}

export const AprobarButton: React.FC<AprobarButtonProps> = ({
  solicitud,
  accionando,
  onAprobar,
  permiso,
  disabled = false,
}) => {
  const { addToast } = useToast();
  const haySeleccion = useHaySeleccion(solicitud._id);
  const { puede, motivo, cargando } = permiso;

  const handleClick = () => {
    if (puede === false) {
      addToast({
        type: 'info',
        title: 'No autorizado',
        message: motivo ?? 'No estás habilitado para aprobar esta solicitud.',
      });
      return;
    }
    onAprobar();
  };

  const isDisabled = disabled || accionando === solicitud._id || solicitud.estado !== 'pendiente' || cargando;
  const sinPermiso = puede === false && solicitud.estado === 'pendiente';

  return (
    <button
      disabled={isDisabled}
      onClick={handleClick}
      aria-describedby={sinPermiso && motivo ? motivoId(solicitud._id) : undefined}
      className={`min-h-11 rounded px-4 text-sm font-semibold text-white transition-colors sm:min-h-0 sm:px-3 sm:py-1 sm:text-xs ${
        sinPermiso
          ? 'bg-slate-400 cursor-not-allowed'
          : 'bg-emerald-600 hover:bg-emerald-700 disabled:bg-emerald-300'
      }`}
      title={sinPermiso ? motivo ?? 'No podés aprobar esta solicitud' : 'Aprobar solicitud'}
    >
      {cargando ? '...' : haySeleccion ? 'Aprobar selección' : 'Aprobar'}
    </button>
  );
};

export default AprobarButton;
