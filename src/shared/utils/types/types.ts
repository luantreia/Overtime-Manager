// =====================================================================================
// TYPES CONSOLIDADOS - overtime-gestion-manager
// Ubicación: shared/utils/types/types.ts
// =====================================================================================

import type { PartidoEstado } from '../../types/modelos.generado';

// ========================================
// TIPOS GENERALES DE USUARIO Y ENTIDADES
// ========================================

export type RolUsuario = 'lector' | 'editor' | 'admin';

export interface Usuario {
  id: string;
  nombre: string;
  email: string;
  rol: RolUsuario;
}

export interface AdminUser {
  _id: string;
  nombre?: string;
  email?: string;
}

// ========================================
// TIPOS DE EQUIPOS
// ========================================

export interface Equipo {
  id: string;
  nombre: string;
  logoUrl?: string;
  staff?: string[];
  descripcion?: string;
}

// ========================================
// TIPOS DE JUGADORES
// ========================================

export type EstadoJugador = 'activo' | 'pendiente' | 'baja';

export interface Jugador {
  id: string;
  nombre: string;
  tag?: string;
  posicion: string;
  estado: EstadoJugador;
  numeroCamiseta?: number;
  rolEnEquipo?: string;
  rol?: string;
  fechaInicio?: string;
  fechaFin?: string | null;
  contratoId?: string;
  creadoPor?: string;
  administradores?: string[];
  alias?: string;
  genero?: string;
  foto?: string;
  nacionalidad?: string;
  perfilReclamado?: boolean;
}

// ========================================
// TIPOS DE SOLICITUDES DE JUGADORES
// ========================================

export interface SolicitudJugador {
  id: string;
  jugador: Jugador;
  estado: 'pendiente' | 'aceptado' | 'rechazado';
  mensaje?: string;
  origen?: 'equipo' | 'jugador';
  fechaSolicitud?: string;
  solicitadoPor?: string;
  equipo?: { id: string; nombre?: string; creadoPor?: string; administradores?: string[] };
  fechaInicio?: string;
  fechaFin?: string | null;
}

export interface ContratoJugadorResumen {
  id: string;
  jugadorNombre: string;
  estado: string;
  rol?: string;
  origen?: 'equipo' | 'jugador';
  fechaInicio?: string;
  fechaFin?: string | null;
  fechaSolicitud?: string;
  fechaAceptacion?: string;
}

// ========================================
// TIPOS DE COMPETENCIAS Y TEMPORADAS
// ========================================

export interface Competencia {
  id: string;
  nombre: string;
  estado: 'activa' | 'finalizada' | 'inscripcion';
  faseActual?: string;
  posicionActual?: number;
}

export interface TemporadaJugador {
  id: string;
  nombre?: string;
  competencia: {
    id?: string;
    nombre?: string;
    modalidad?: string;
    categoria?: string;
  };
  equipo: {
    id?: string;
    nombre?: string;
  };
  fechaInicio?: string;
  fechaFin?: string | null;
  estado?: 'aceptado' | 'baja' | 'suspendido' | 'activo';
  /** La temporada está cerrada, tenga o no fecha de fin. */
  finalizada?: boolean;
  /** false: la juega su equipo, pero la organización no lo anotó en la lista de jugadores. */
  enLista?: boolean;
  rol?: string;
  descripcion?: string;
}

export interface EquipoCompetencia {
  id: string;
  equipo: Equipo;
  competencia: Competencia;
  estado: 'pendiente' | 'aceptado' | 'rechazado';
  fixtureUrl?: string;
}

// ========================================
// TIPOS DE PARTIDOS
// ========================================

export interface SetPartido {
  _id: string;
  numeroSet: number;
  estadoSet: string;
  ganadorSet: string;
  marcadorLocal?: number;
  marcadorVisitante?: number;
}

export interface Partido {
  id: string;
  fecha: string;
  hora?: string;
  /** El fixture se arma sin día: `fecha` es un relleno hasta que la organización lo pone. */
  fechaAConfirmar?: boolean;
  rival?: string;
  equipoLocal?: {
    _id: string;
    nombre: string;
    escudo?: string;
  };
  equipoVisitante?: {
    _id: string;
    nombre: string;
    escudo?: string;
  };
  marcadorLocal?: number;
  marcadorVisitante?: number;
  estado: PartidoEstado;
  escenario?: string;
  competencia?: Competencia;
  resultado?: {
    puntosEquipo: number;
    puntosRival: number;
  };
  sets?: SetPartido[];
}

export interface JugadorPartido {
  id: string;
  partidoId: string;
  jugador: Jugador;
  rol: 'jugador' | 'entrenador';
  confirmoAsistencia?: boolean;
  notas?: string;
  equipo?: string | { _id?: string };
  numero?: number;
}

export interface SolicitudCompetencia {
  id: string;
  competencia: Competencia;
  estado: 'pendiente' | 'aprobada' | 'rechazada';
  fechaSolicitud: string;
}

// ========================================
// TIPOS DE ESTADÍSTICAS
// ========================================

export interface EstadisticaJugador {
  jugador: Jugador;
  partidosJugados: number;
  puntosPromedio: number;
  bloqueosPromedio: number;
  efectividad: number;
  faltasPromedio: number;
}

export interface EstadisticaEquipoResumen {
  racha: Array<'W' | 'D' | 'L'>;
  efectividadEquipo: number;
  puntosPorPartido: number;
  posicionActual?: number;
}

export interface DashboardResumen {
  proximosPartidos: Partido[];
  jugadoresActivos: number;
  solicitudesPendientes: number;
  resumenEquipo?: EstadisticaEquipoResumen;
}

export interface Notificacion {
  id: string;
  tipo: 'jugador' | 'competencia' | 'partido' | 'sistema';
  titulo: string;
  descripcion: string;
  fecha: string;
  leida: boolean;
  relacionadoId?: string;
}