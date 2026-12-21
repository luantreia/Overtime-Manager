import type { SetPartidoEstadoSet } from '../../../shared/types/modelos.generado';
import { authFetch } from '../../../shared/utils/authFetch';
import type { Partido, Competencia } from '../../../types';
import { isValidObjectId, InvalidObjectIdError } from '../../../shared/utils/validateObjectId';

type PartidoQuery = {
  equipoId: string;
  // Estado de UI: se traduce al enum del backend antes de mandarlo (un valor fuera del enum
  // no da error, devuelve 0 partidos).
  estado?: Partido['estado'];
  competenciaId?: string;
};

export type PartidoMapeado = Partido & {
  // Instante original (ISO UTC) tal como lo devuelve el backend. Usar este campo para comparar
  // fechas: `fecha` y `hora` ya están expresados en hora local.
  fechaISO: string;
};

export type EquipoReferencia = string | { _id: string };

export type PartidoDetallado = BackendPartido & {
  marcadorModificadoManualmente?: boolean;
  modalidad?: string;
  categoria?: string;
  sets?: SetPartido[];
  modoVisualizacion?: 'automatico' | 'manual';
  modoEstadisticas?: 'automatico' | 'manual';
};

export type SetPartido = {
  _id: string;
  partido: string;
  numeroSet: number;
  estadoSet: SetPartidoEstadoSet;
  ganadorSet: 'local' | 'visitante' | 'empate' | 'pendiente' | string;
  estadisticas?: unknown;
  creadoPor?: string;
  marcadorLocal?: number;
  marcadorVisitante?: number;
};

type BackendCompetencia = {
  _id: string;
  nombre?: string;
};

type BackendEquipoRef = {
  _id: string;
  nombre?: string;
  escudo?: string;
};

export type EquipoRef = BackendEquipoRef | string | null | undefined;

export const extractEquipoId = (equipo?: EquipoRef): string | undefined => {
  if (!equipo) return undefined;
  return typeof equipo === 'string' ? equipo : equipo._id;
};

export const extractEquipoNombre = (equipo?: EquipoRef, fallback: string = 'Equipo'): string => {
  if (!equipo) return fallback;
  if (typeof equipo === 'string') {
    return equipo || fallback;
  }
  return equipo.nombre ?? fallback;
};

type BackendPartido = {
  _id: string;
  nombrePartido?: string;
  fecha: string;
  ubicacion?: string;
  competencia?: BackendCompetencia | string;
  equipoLocal?: BackendEquipoRef | string;
  equipoVisitante?: BackendEquipoRef | string;
  marcadorLocal?: number;
  marcadorVisitante?: number;
  estado?: 'programado' | 'en_juego' | 'finalizado' | 'suspendido' | 'cancelado' | string;
};

const mapCompetencia = (data?: BackendPartido['competencia']): Competencia | undefined => {
  if (!data) return undefined;
  if (typeof data === 'string') {
    return {
      id: data,
      nombre: 'Competencia',
      estado: 'activa',
    };
  }
  return {
    id: data._id,
    nombre: data.nombre ?? 'Competencia',
    estado: 'activa',
  };
};

const mapEquipoNombre = (
  equipo?: BackendEquipoRef | string,
): { id: string; nombre: string; escudo?: string } | undefined => {
  if (!equipo) return undefined;
  if (typeof equipo === 'string') {
    return { id: equipo, nombre: 'Equipo' };
  }
  return { id: equipo._id, nombre: equipo.nombre ?? 'Equipo', escudo: equipo.escudo };
};

export const mapEstadoPartido = (estado?: BackendPartido['estado']): Partido['estado'] => {
  switch (estado) {
    case 'programado':
      return 'pendiente';
    case 'en_juego':
      return 'confirmado';
    case 'finalizado':
      return 'finalizado';
    case 'suspendido':
      return 'suspendido';
    case 'cancelado':
      return 'cancelado';
    default:
      return 'pendiente';
  }
};

export const mapEstadoPartidoToBackend = (
  estado?: Partido['estado'] | BackendPartido['estado'],
): BackendPartido['estado'] => {
  switch (estado) {
    case 'pendiente':
    case 'programado':
    case undefined:
      return 'programado';
    case 'confirmado':
    case 'en_juego':
      return 'en_juego';
    case 'finalizado':
      return 'finalizado';
    case 'suspendido':
      return 'suspendido';
    case 'cancelado':
      return 'cancelado';
    default:
      return 'programado';
  }
};

const pad2 = (n: number) => String(n).padStart(2, '0');

// Fecha y hora en la zona local del navegador. No usar `split('T')` sobre el ISO: eso da la
// fecha y la hora en UTC y corre los partidos (en Argentina, UTC-3, un partido de las 19:00
// aparecía a las 22:00 y los de la noche caían al día siguiente).
const fechaLocal = (fecha: Date): string =>
  `${fecha.getFullYear()}-${pad2(fecha.getMonth() + 1)}-${pad2(fecha.getDate())}`;
const horaLocal = (fecha: Date): string => `${pad2(fecha.getHours())}:${pad2(fecha.getMinutes())}`;

const mapPartido = (partido: BackendPartido, contextoEquipoId?: string): PartidoMapeado => {
  const competencia = mapCompetencia(partido.competencia);
  const local = mapEquipoNombre(partido.equipoLocal);
  const visitante = mapEquipoNombre(partido.equipoVisitante);

  const esLocal = contextoEquipoId && local && local.id === contextoEquipoId;
  const esVisitante = contextoEquipoId && visitante && visitante.id === contextoEquipoId;

  const estado = mapEstadoPartido(partido.estado);

  const instante = new Date(partido.fecha);
  const fechaValida = !Number.isNaN(instante.getTime());
  const fecha = fechaValida ? fechaLocal(instante) : partido.fecha;
  const hora = fechaValida ? horaLocal(instante) : undefined;

  let rivalNombre = visitante?.nombre ?? local?.nombre ?? partido.nombrePartido ?? 'Rival';
  if (esLocal && visitante?.nombre) {
    rivalNombre = visitante.nombre;
  } else if (esVisitante && local?.nombre) {
    rivalNombre = local.nombre;
  }

  if (!rivalNombre) {
    rivalNombre = 'Rival';
  }

  const puntosEquipo = esLocal
    ? partido.marcadorLocal ?? 0
    : esVisitante
    ? partido.marcadorVisitante ?? 0
    : partido.marcadorLocal ?? 0;
  const puntosRival = esLocal
    ? partido.marcadorVisitante ?? 0
    : esVisitante
    ? partido.marcadorLocal ?? 0
    : partido.marcadorVisitante ?? 0;

  // El marcador del backend vale 0 por default también en partidos no jugados. Solo se expone
  // cuando el partido ya se jugó o se está jugando; si no, la tarjeta muestra "vs".
  const tieneMarcador = partido.estado === 'en_juego' || partido.estado === 'finalizado' || partido.estado === 'suspendido';

  const mapped: PartidoMapeado = {
    id: partido._id,
    fecha,
    hora,
    rival: rivalNombre,
    // La tarjeta compartida (PartidoCard) lee equipoLocal/equipoVisitante y los marcadores con
    // esos nombres. Sin estos campos mostraba "Local"/"Visitante" y 0-0.
    equipoLocal: local ? { _id: local.id, nombre: local.nombre, escudo: local.escudo } : undefined,
    equipoVisitante: visitante ? { _id: visitante.id, nombre: visitante.nombre, escudo: visitante.escudo } : undefined,
    marcadorLocal: tieneMarcador ? partido.marcadorLocal ?? 0 : undefined,
    marcadorVisitante: tieneMarcador ? partido.marcadorVisitante ?? 0 : undefined,
    estado,
    escenario: partido.ubicacion,
    competencia,
    fechaISO: partido.fecha,
  };

  if (estado === 'finalizado') {
    mapped.resultado = {
      puntosEquipo,
      puntosRival,
    };
  }

  return mapped;
};

export const getPartidos = async ({ equipoId, estado, competenciaId }: PartidoQuery): Promise<PartidoMapeado[]> => {
  const params = new URLSearchParams();
  if (equipoId) params.set('equipo', equipoId);
  const estadoBackend = estado ? mapEstadoPartidoToBackend(estado) : undefined;
  if (estadoBackend) params.set('estado', estadoBackend);
  if (competenciaId) params.set('competencia', competenciaId);
  // El backend pagina (default 20, tope 1000) y responde `{ items, total, ... }`. Antes se
  // trataba la respuesta como array y la pantalla de partidos quedaba vacía.
  params.set('limit', '1000');

  const res = await authFetch<BackendPartido[] | { items: BackendPartido[] }>(`/partidos?${params.toString()}`);
  const partidos = Array.isArray(res) ? res : res?.items ?? [];
  return partidos.map((partido) => mapPartido(partido, equipoId));
};

export const getPartidoDetallado = (partidoId: string) =>
  (isValidObjectId(partidoId)
    ? authFetch<PartidoDetallado>(`/partidos/${partidoId}`)
    : Promise.reject(new InvalidObjectIdError('ID inválido (cliente)')));

export const obtenerSetsDePartido = (partidoId: string) =>
  (isValidObjectId(partidoId)
    ? authFetch<SetPartido[]>(`/set-partido?partido=${partidoId}`)
    : Promise.reject(new InvalidObjectIdError('ID inválido (cliente)')));
