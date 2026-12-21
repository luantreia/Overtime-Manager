import type { PartidoEstado } from '../types/modelos.generado';

// Único mapa PartidoEstado → texto para la UI. El enum viene del schema del backend (generado);
// si el backend agrega un estado, el compilador obliga a sumarlo acá.
export const ETIQUETA_ESTADO_PARTIDO: Record<PartidoEstado, string> = {
  programado: 'Programado',
  en_juego: 'En juego',
  finalizado: 'Finalizado',
  suspendido: 'Suspendido',
  cancelado: 'Cancelado',
};

export const etiquetaEstadoPartido = (estado?: PartidoEstado): string =>
  estado ? ETIQUETA_ESTADO_PARTIDO[estado] : 'Sin estado';

/** Con estos estados el marcador ya tiene sentido; en los demás se muestra "vs". */
export const partidoTieneMarcador = (estado?: PartidoEstado): boolean =>
  estado === 'en_juego' || estado === 'finalizado' || estado === 'suspendido';
