import { authFetch } from '../../../shared/utils/authFetch';

/** Aviso que llega del backend (colección Notificacion). `app` dice en qué panel se resuelve. */
export interface Aviso {
  _id: string;
  tipo: string;
  titulo: string;
  mensaje: string;
  /** Ruta interna de la app destino (p. ej. "/entrenamientos"). Puede venir vacía. */
  link: string;
  app: 'manager' | 'dt' | 'organizaciones';
  entidad: string | null;
  entidadId: string | null;
  leida: boolean;
  createdAt: string;
}

export interface ListaAvisos {
  items: Aviso[];
  total: number;
  noLeidas: number;
  page: number;
  limit: number;
  pages: number;
}

export const getAvisos = (page = 1, limit = 10): Promise<ListaAvisos> =>
  authFetch<ListaAvisos>(`/notificaciones?page=${page}&limit=${limit}`);

export const marcarAvisoLeido = (id: string): Promise<unknown> =>
  authFetch(`/notificaciones/${id}/leida`, { method: 'PATCH' });

export const marcarTodosLeidos = (): Promise<unknown> =>
  authFetch('/notificaciones/leidas', { method: 'PATCH' });

/**
 * Origen del socket: la misma base que REST pero sin el sufijo `/api`. Si REACT_APP_API_URL no
 * es absoluta (queda el `/api` por defecto), se usa el mismo origen de la página.
 */
export const origenSocket = (): string => {
  if (process.env.REACT_APP_SOCKET_URL) return process.env.REACT_APP_SOCKET_URL;
  const base = process.env.REACT_APP_API_URL ?? '';
  if (/^https?:\/\//.test(base)) return base.replace(/\/api\/?$/, '');
  // La API relativa (/api) pasa por el proxy de CRA en dev y por el rewrite de Vercel en prod,
  // pero Vercel no hace de proxy para websockets: el socket tiene que ir directo al backend.
  return process.env.NODE_ENV === 'development'
    ? 'http://localhost:5000'
    : 'https://overtime-ddyl.onrender.com';
};
