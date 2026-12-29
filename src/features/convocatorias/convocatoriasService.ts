import { authFetch } from '../../shared/utils/authFetch';

export type Respuesta = 'sin_respuesta' | 'voy' | 'no_voy';

/** Una convocatoria para una de las fichas de la persona logueada (puede administrar más de una). */
export interface MiConvocatoria {
  _id: string;
  partidoId: string;
  jugadorId: string;
  jugador: string;
  fecha: string;
  lugar: string;
  estadoPartido: string;
  equipo: { _id: string; nombre: string; escudo?: string };
  rival: string | null;
  indicaciones: string;
  compartirRival: boolean;
  abierta: boolean;
  respuesta: Respuesta;
  motivo: string;
  porStaff: boolean;
  /** Lo que había contestado antes de que el partido cambiara de día. */
  respuestaPrevia: 'voy' | 'no_voy' | null;
  convocados: Array<{ jugadorId: string; jugador: string; respuesta: Respuesta }>;
}

export interface PartidoVisto {
  partidoId: string;
  fecha: string;
  contra: string;
  aFavor: number;
  enContra: number;
  resultado: 'ganado' | 'perdido' | 'empate';
}
export interface ResumenRival {
  forma: PartidoVisto[];
  historial: PartidoVisto[];
  destacados: Array<{ jugadorId: string; jugador: string; efectividad: number; partidos: number }>;
}

export const getMisConvocatorias = async (): Promise<MiConvocatoria[]> =>
  (await authFetch<{ convocatorias: MiConvocatoria[] }>('/convocatorias/mias'))?.convocatorias ?? [];

export const responderConvocatoria = (id: string, jugador: string, respuesta: Respuesta, motivo?: string) =>
  authFetch<{ ok: boolean }>(`/convocatorias/${id}/respuesta`, { method: 'PUT', body: { jugador, respuesta, motivo } });

export const getRival = async (id: string) =>
  (await authFetch<{ rival: ResumenRival | null }>(`/convocatorias/${id}/rival`)).rival;
