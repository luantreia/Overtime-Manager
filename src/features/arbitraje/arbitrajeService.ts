import { authFetch } from '../../shared/utils/authFetch';

export type PartidoArbitrado = {
  _id: string;
  fecha: string;
  fechaConfirmada: boolean;
  estado: 'programado' | 'en_juego';
  local: string | null;
  visitante: string | null;
  competencia: string | null;
  sede: string | null;
  cancha: string | null;
};
export type DesignacionEquipo = {
  _id: string;
  equipo: { _id: string; nombre: string };
  partido: PartidoArbitrado;
  puestos: { rol: string; puesto: string; cantidad: number; personas: { usuarioId: string; nombre: string }[] }[];
  /** El puesto que tomé yo, si me anoté. */
  yo: string | null;
};
/** 'otro': ya tiene un lugar en la organización, pero no como árbitro. */
export type OrganizacionParaArbitrar = { _id: string; nombre: string; logo: string | null; estado: 'arbitro' | 'postulado' | 'otro' | null; cercana: boolean };

type EquipoTerminado = { nombre?: string } | null;
export type MiArbitraje = {
  proximos: { partido: PartidoArbitrado; puestos: { rol: string; puesto: string; equipo: string | null }[] }[];
  delEquipo: DesignacionEquipo[];
  arbitraje: {
    dirigidos: number;
    puestos: { rol: string; puesto: string; cantidad: number }[];
    partidos: {
      partido: { id: string; fecha: string; fechaConfirmada?: boolean; marcadorLocal?: number; marcadorVisitante?: number; equipoLocal?: EquipoTerminado; equipoVisitante?: EquipoTerminado; competencia?: { nombre?: string } | null };
      puestos: string[];
    }[];
  };
  organizaciones: OrganizacionParaArbitrar[];
};

export const getMiArbitraje = () => authFetch<MiArbitraje>('/arbitros/mio');
export const anotarme = (designacionId: string, rol: string) => authFetch(`/arbitros/designaciones/${designacionId}/yo`, { method: 'POST', body: { rol } });
export const bajarme = (designacionId: string) => authFetch(`/arbitros/designaciones/${designacionId}/yo`, { method: 'DELETE' });
export const postularme = (organizacion: string) => authFetch('/arbitros/postulaciones', { method: 'POST', body: { organizacion } });
export const retirarPostulacion = (organizacion: string) => authFetch(`/arbitros/postulaciones/${organizacion}`, { method: 'DELETE' });
