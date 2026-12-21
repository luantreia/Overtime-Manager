import React from 'react';
import { NotificacionesPanel } from '../../../shared/features/notificaciones/components/NotificacionesPanel';
import type { SolicitudEdicionTipo } from '../../../shared/features/solicitudes/types/solicitudesEdicion';

// Constante de módulo: el panel usa esta referencia en sus efectos; un array nuevo por render
// reiniciaría la carga y el polling.
const TIPOS_CONTRATOS_JUGADOR: SolicitudEdicionTipo[] = [
  'jugador-equipo-crear',
  'jugador-equipo-editar',
  'jugador-equipo-eliminar',
];

export default function NotificacionesPage() {
  return (
    <NotificacionesPanel
      title="Notificaciones"
      description="Gestiona las solicitudes de edición de plantillas"
      allowedTipos={TIPOS_CONTRATOS_JUGADOR}
      entityType="none"
      scope="aprobables"
      // canApprove sin pasar: el backend decide por fila (AprobarButton consulta /aprobadores).
      showCategoriaFilter={true}
      showEntidadFilter={false}
    />
  );
}
