import { authFetch } from '../../../shared/utils/authFetch';
import { isValidObjectId, InvalidObjectIdError } from '../../../shared/utils/validateObjectId';
import { leerItems } from '../../../shared/utils/paginacion';
import { idsQueAdministran, type RefPersona } from '../../../shared/features/solicitudes/aprobacionFichaje';
import type { Equipo } from '../../../types';

export type UpdateEquipoPayload = {
  nombre?: string;
  logoUrl?: string;
  descripcion?: string;
};

type BackendEquipo = {
  _id: string;
  nombre: string;
  escudo?: string;
  descripcion?: string;
  administradores?: string[];
};

const mapEquipo = (equipo: BackendEquipo): Equipo => ({
  id: equipo._id,
  nombre: equipo.nombre,
  logoUrl: equipo.escudo,
  descripcion: equipo.descripcion,
  staff: equipo.administradores?.map((admin) => {
    if (typeof admin === 'string') {
      return admin;
    }
    const adminObj = admin as unknown as { _id?: string; email?: string; nombre?: string };
    return adminObj.nombre ?? adminObj.email ?? adminObj._id ?? 'Administrador';
  }),
});

export const getEquiposDelUsuario = async (): Promise<Equipo[]> => {
  // /equipos/admin: sólo los equipos que esta cuenta administra (`/equipos` lista todos y pagina).
  const equipos = await authFetch<BackendEquipo[]>('/equipos/admin');
  return equipos.map(mapEquipo);
};

export const getEquipo = async (equipoId: string): Promise<Equipo> => {
  if (!isValidObjectId(equipoId)) {
    throw new InvalidObjectIdError('ID inválido (cliente)');
  }

  const equipo = await authFetch<BackendEquipo>(`/equipos/${equipoId}`);
  return mapEquipo(equipo);
};

/** Quiénes administran el equipo, incluida la persona que lo creó. */
export const getEquipoAdministradoresIds = async (equipoId: string): Promise<string[]> =>
  idsQueAdministran(await authFetch<{ creadoPor?: RefPersona; administradores?: RefPersona[] }>(`/equipos/${equipoId}`));

export interface EquipoOpcion {
  id: string;
  nombre: string;
  escudo?: string;
  tipo?: string;
  pais?: string;
}

type EquipoListado = { _id: string; nombre: string; escudo?: string; tipo?: string; pais?: string };

/**
 * Opciones de equipo para un buscador. El backend pagina y devuelve `{ items, total, ... }`,
 * filtra por `search` (no `q`) y no conoce `excluir`: ese filtro se hace acá.
 */
export const obtenerOpcionesEquipos = async (query: string, excluirId?: string): Promise<EquipoOpcion[]> => {
  const params = new URLSearchParams();
  if (query) params.set('search', query);

  const respuesta = await authFetch<{ items: EquipoListado[] }>(`/equipos?${params.toString()}`);
  const data = leerItems<EquipoListado>(respuesta).filter((item) => item._id !== excluirId);

  return data.map((item) => ({
    id: item._id,
    nombre: item.nombre,
    escudo: item.escudo,
    tipo: item.tipo,
    pais: item.pais,
  }));
};

export const actualizarEquipo = async (
  equipoId: string,
  payload: UpdateEquipoPayload
): Promise<Equipo> => {
  const body: Record<string, unknown> = {
    nombre: payload.nombre,
    descripcion: payload.descripcion,
  };

  if (payload.logoUrl !== undefined) {
    body.escudo = payload.logoUrl;
  }

  const equipo = await authFetch<BackendEquipo>(`/equipos/${equipoId}`, {
    method: 'PUT',
    body,
  });

  return mapEquipo(equipo);
};
