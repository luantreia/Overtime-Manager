import { authFetch } from '../../../shared/utils/authFetch';

/**
 * Contratos verificados en el backend:
 * - GET /api/fases?temporada=ID → lista de fases (público). Campos usados: _id, nombre, tipo, estado, orden.
 * - GET /api/fases/:id/tabla    → { fase, calculada, posiciones[] } (público).
 *   `calculada` = false cuando la posición todavía no se recalculó; la tabla es provisoria.
 */

export type FaseResumen = {
  _id: string;
  nombre: string;
  tipo: string;
  estado: 'programada' | 'en_curso' | 'finalizada' | string;
  orden: number;
};

export type FilaTabla = {
  _id: string;
  equipo: { _id: string; nombre: string; escudo: string | null } | null;
  grupo: string | null;
  division: string | null;
  posicion: number | null;
  puntos: number;
  partidosJugados: number;
  partidosGanados: number;
  partidosEmpatados: number;
  partidosPerdidos: number;
  diferenciaPuntos: number;
  clasificado: boolean;
  eliminado: boolean;
};

export type TablaFase = {
  fase: { _id: string; nombre: string; tipo: string };
  calculada: boolean;
  posiciones: FilaTabla[];
};

/** Lo que necesita la pantalla: la fase en la que está el equipo y su tabla. */
export type TablaActual = {
  fase: FaseResumen;
  calculada: boolean;
  filas: FilaTabla[];
  /** Sin esto no hay forma de saber qué fila es el equipo del jugador. */
  miEquipoId: string;
};

const getFasesDeTemporada = (temporadaId: string) =>
  authFetch<FaseResumen[]>(`/fases?temporada=${encodeURIComponent(temporadaId)}`);

const getTablaFase = (faseId: string) => authFetch<TablaFase>(`/fases/${faseId}/tabla`);

/**
 * Elige la fase actual del equipo dentro de la temporada:
 * 1) una fase "en_curso" en la que aparezca el equipo;
 * 2) si no hay, la más avanzada (mayor `orden`) en la que aparezca.
 * Si el equipo no aparece en ninguna tabla, devuelve `null` (todavía no está en una fase con tabla).
 */
export const cargarTablaActual = async (
  temporadaId: string,
  equipoId: string,
): Promise<TablaActual | null> => {
  const fases = await getFasesDeTemporada(temporadaId);
  if (fases.length === 0) return null;

  const tablas = await Promise.all(fases.map((f) => getTablaFase(f._id)));

  const candidatas = fases
    .map((fase, i) => ({ fase, tabla: tablas[i] }))
    .filter(({ tabla }) => tabla.posiciones.some((fila) => fila.equipo?._id === equipoId));

  if (candidatas.length === 0) return null;

  const enCurso = candidatas.find(({ fase }) => fase.estado === 'en_curso');
  const elegida = enCurso ?? [...candidatas].sort((a, b) => b.fase.orden - a.fase.orden)[0];

  return {
    fase: elegida.fase,
    calculada: elegida.tabla.calculada,
    filas: elegida.tabla.posiciones,
    miEquipoId: equipoId,
  };
};
