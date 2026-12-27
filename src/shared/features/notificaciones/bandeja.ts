// Única fuente del filtro de la bandeja del jugador: la página de Notificaciones y el badge del
// Navbar deben usar esto para no divergir.

import type { SolicitudEdicionTipo } from '../solicitudes/types/solicitudesEdicion';
import { getSolicitudesEdicion } from '../solicitudes/services/solicitudesEdicionService';
import { recorrerPaginas } from '../../utils/paginacion';

/** Tipos de solicitud que el jugador ve y resuelve en su bandeja. */
export const TIPOS_BANDEJA_JUGADOR: SolicitudEdicionTipo[] = [
  'jugador-equipo-crear',
  'jugador-equipo-editar',
  'jugador-equipo-eliminar',
  'jugador-claim',
  'usuario-solicitar-admin-jugador',
];

/** Scope de la bandeja: lo que el usuario puede aprobar, no sólo lo que creó. */
export const SCOPE_BANDEJA_JUGADOR = 'aprobables' as const;

/**
 * Cuántas solicitudes pendientes hay en la bandeja. Mismo filtro que la página: tipos y scope
 * de arriba, todas las páginas (el backend pagina y un tipo por pedido).
 */
export const contarPendientesBandeja = async (): Promise<number> => {
  const porTipo = await Promise.all(
    TIPOS_BANDEJA_JUGADOR.map((tipo) =>
      recorrerPaginas((page) =>
        getSolicitudesEdicion({
          tipo,
          estado: 'pendiente',
          scope: SCOPE_BANDEJA_JUGADOR,
          page,
          limit: 100,
        } as Parameters<typeof getSolicitudesEdicion>[0]).then((r) => ({
          items: r.solicitudes,
          totalPages: r.totalPages,
        }))
      )
    )
  );
  return porTipo.reduce((total, lista) => total + lista.length, 0);
};
