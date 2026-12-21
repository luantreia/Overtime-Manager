import { useEffect, useSyncExternalStore } from 'react';
import { io, type Socket } from 'socket.io-client';
import { useAuth } from '../../../app/providers/AuthContext';
import {
  getAvisos,
  marcarAvisoLeido,
  marcarTodosLeidos,
  origenSocket,
  type Aviso,
} from '../services/avisosService';

const TAMANO_LISTA = 10;

export interface EstadoAvisos {
  noLeidas: number;
  /** Últimos avisos (página 1), más recientes primero. */
  ultimos: Aviso[];
  /** Último aviso que llegó en vivo. `seq` cambia en cada llegada, así un mismo aviso no se repite. */
  nuevo: { aviso: Aviso; seq: number } | null;
}

const VACIO: EstadoAvisos = { noLeidas: 0, ultimos: [], nuevo: null };

// Singleton: Navbar y la fila móvil montan este hook a la vez. Una sola conexión de socket y un
// solo estado para todos (mismo criterio que usePendientesDelJugador).
let estado: EstadoAvisos = VACIO;
const suscriptores = new Set<() => void>();
let socket: Socket | null = null;
let tokenActual: string | null = null;
let secuencia = 0;

const publicar = (siguiente: EstadoAvisos) => {
  estado = siguiente;
  suscriptores.forEach((avisar) => avisar());
};

const suscribir = (avisar: () => void) => {
  suscriptores.add(avisar);
  return () => {
    suscriptores.delete(avisar);
  };
};

const leer = () => estado;

const refrescar = async (token: string) => {
  try {
    const lista = await getAvisos(1, TAMANO_LISTA);
    // Si cambió la sesión mientras esperábamos, la respuesta es de otra persona: se descarta.
    if (tokenActual !== token) return;
    publicar({ ...estado, noLeidas: lista.noLeidas, ultimos: lista.items });
  } catch {
    // Sin red o sin sesión: se conserva lo último que se mostró.
  }
};

/** Conecta con el token de la sesión; con `null` (logout) cierra el socket y vacía el estado. */
export const conectarAvisos = (token: string | null) => {
  if (token === tokenActual) return;

  socket?.off();
  socket?.disconnect();
  socket = null;
  tokenActual = token;

  if (!token) {
    publicar(VACIO);
    return;
  }

  // El token va en el handshake; socket.io reintenta solo si se corta la conexión.
  const conexion = io(origenSocket(), { auth: { token } });
  socket = conexion;
  conexion.on('connect', () => void refrescar(token));
  conexion.on('notificacion:nueva', (aviso: Aviso) => {
    secuencia += 1;
    publicar({ ...estado, nuevo: { aviso, seq: secuencia } });
    void refrescar(token);
  });
  void refrescar(token);
};

/** Vuelve a pedir la lista (p. ej. al abrir el panel). */
export const refrescarAvisos = () => {
  if (tokenActual) void refrescar(tokenActual);
};

export const marcarAvisoComoLeido = async (id: string) => {
  const aviso = estado.ultimos.find((a) => a._id === id);
  if (!aviso || aviso.leida) return;
  publicar({
    ...estado,
    noLeidas: Math.max(0, estado.noLeidas - 1),
    ultimos: estado.ultimos.map((a) => (a._id === id ? { ...a, leida: true } : a)),
  });
  try {
    await marcarAvisoLeido(id);
  } catch {
    refrescarAvisos();
  }
};

export const marcarTodosComoLeidos = async () => {
  if (estado.noLeidas === 0) return;
  publicar({
    ...estado,
    noLeidas: 0,
    ultimos: estado.ultimos.map((a) => ({ ...a, leida: true })),
  });
  try {
    await marcarTodosLeidos();
  } catch {
    refrescarAvisos();
  }
};

export const useAvisos = (): EstadoAvisos => {
  const { token } = useAuth();

  useEffect(() => {
    conectarAvisos(token);
  }, [token]);

  return useSyncExternalStore(suscribir, leer, leer);
};
