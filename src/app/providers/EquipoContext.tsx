import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { getEquiposDelJugador } from '../../features/jugadores/services/jugadorEquipoService';
import { useJugador } from './JugadorContext';
import type { Equipo } from '../../types';

/**
 * Equipos del jugador seleccionado (no de la cuenta). Va montado dentro de JugadorProvider,
 * así que cambiar de jugador en PlayerSelector recarga la lista y resetea el equipo.
 *
 * Modo "Todos mis equipos": sólo existe con 2 o más equipos. En ese modo `modoTodos` es true y
 * `equipoSeleccionado` es null; las pantallas (partidos, entrenamientos) consultan todos.
 *
 * Modo LoD: tampoco hay equipo (se juega con equipos armados en el momento). Está siempre
 * disponible, incluso para quien no tiene equipo.
 *
 * Nunca se expone la lista de un jugador anterior: el estado guarda a qué jugador pertenece y
 * los valores derivados sólo se devuelven si coincide con el jugador actual.
 */
type EquipoContextValue = {
  equipos: Equipo[];
  /** null en modo "Todos mis equipos", en modo LoD o si no hay equipos. */
  equipoSeleccionado: Equipo | null;
  /** true cuando el jugador tiene 2+ equipos y eligió "Todos mis equipos". */
  modoTodos: boolean;
  /** true cuando se eligió ver LoD en lugar de un equipo. */
  modoLod: boolean;
  loading: boolean;
  error: boolean;
  seleccionarEquipo: (equipoId: string) => void;
  seleccionarTodos: () => void;
  seleccionarLod: () => void;
  recargarEquipos: () => void;
};

type EstadoEquipos = {
  jugadorId: string | null;
  equipos: Equipo[];
  equipoId: string | null;
  todos: boolean;
  lod: boolean;
  loading: boolean;
  error: boolean;
};

const EquipoContext = createContext<EquipoContextValue | undefined>(undefined);

// Última elección por jugador: { [jugadorId]: equipoId | TODOS_LOS_EQUIPOS | MODO_LOD }.
const STORAGE_KEY = 'overtime_equipo_por_jugador';
export const TODOS_LOS_EQUIPOS = '__todos__';
export const MODO_LOD = '__lod__';

const leerElecciones = (): Record<string, string> => {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : {};
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
};

const guardarEleccion = (jugadorId: string, valor: string) => {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ ...leerElecciones(), [jugadorId]: valor }));
  } catch {
    // Storage lleno o bloqueado: la selección sigue vigente en memoria.
  }
};

const SIN_EQUIPOS: Equipo[] = [];
const ESTADO_VACIO: EstadoEquipos = {
  jugadorId: null,
  equipos: [],
  equipoId: null,
  todos: false,
  lod: false,
  loading: false,
  error: false,
};

export const EquipoProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { jugadorSeleccionado } = useJugador();
  const jugadorId = jugadorSeleccionado?.id ?? null;
  const [estado, setEstado] = useState<EstadoEquipos>(ESTADO_VACIO);
  const [recarga, setRecarga] = useState(0);

  useEffect(() => {
    if (!jugadorId) {
      setEstado(ESTADO_VACIO);
      return;
    }

    let cancelado = false;
    // LoD no depende de la lista de equipos: vale desde el arranque y aunque falle la carga.
    const lod = leerElecciones()[jugadorId] === MODO_LOD;
    setEstado({ jugadorId, equipos: [], equipoId: null, todos: false, lod, loading: true, error: false });

    getEquiposDelJugador(jugadorId, { soloVigentes: true })
      .then((lista) => {
        if (cancelado) return;
        const guardado = leerElecciones()[jugadorId];
        const todos = guardado === TODOS_LOS_EQUIPOS && lista.length >= 2;
        const equipoId = lista.find((e) => e.id === guardado)?.id ?? lista[0]?.id ?? null;
        setEstado({ jugadorId, equipos: lista, equipoId, todos, lod: guardado === MODO_LOD, loading: false, error: false });
      })
      .catch((err) => {
        if (cancelado) return;
        console.error('Error cargando equipos del jugador', err);
        setEstado({ jugadorId, equipos: [], equipoId: null, todos: false, lod, loading: false, error: true });
      });

    return () => {
      cancelado = true;
    };
  }, [jugadorId, recarga]);

  // Sólo valores del jugador actual: si el estado todavía es de otro jugador, no hay equipos.
  const delJugadorActual = estado.jugadorId === jugadorId;
  const equipos = delJugadorActual ? estado.equipos : SIN_EQUIPOS;
  const modoLod = delJugadorActual && estado.lod;
  const modoTodos = delJugadorActual && !modoLod && estado.todos && equipos.length >= 2;
  const equipoSeleccionado = delJugadorActual && !modoTodos && !modoLod
    ? equipos.find((e) => e.id === estado.equipoId) ?? null
    : null;
  const loading = jugadorId !== null && (!delJugadorActual || estado.loading);
  const error = delJugadorActual && estado.error;

  const seleccionarEquipo = useCallback(
    (equipoId: string) => {
      if (!jugadorId) return;
      if (!estado.equipos.some((e) => e.id === equipoId)) return;
      setEstado((prev) => (prev.jugadorId === jugadorId ? { ...prev, equipoId, todos: false, lod: false } : prev));
      guardarEleccion(jugadorId, equipoId);
    },
    [jugadorId, estado.equipos],
  );

  const seleccionarTodos = useCallback(() => {
    if (!jugadorId || estado.equipos.length < 2) return;
    setEstado((prev) => (prev.jugadorId === jugadorId ? { ...prev, todos: true, lod: false } : prev));
    guardarEleccion(jugadorId, TODOS_LOS_EQUIPOS);
  }, [jugadorId, estado.equipos.length]);

  const seleccionarLod = useCallback(() => {
    if (!jugadorId) return;
    setEstado((prev) => (prev.jugadorId === jugadorId ? { ...prev, lod: true } : prev));
    guardarEleccion(jugadorId, MODO_LOD);
  }, [jugadorId]);

  const recargarEquipos = useCallback(() => setRecarga((n) => n + 1), []);

  const value = useMemo(
    () => ({
      equipos,
      equipoSeleccionado,
      modoTodos,
      modoLod,
      loading,
      error,
      seleccionarEquipo,
      seleccionarTodos,
      seleccionarLod,
      recargarEquipos,
    }),
    [equipos, equipoSeleccionado, modoTodos, modoLod, loading, error, seleccionarEquipo, seleccionarTodos, seleccionarLod, recargarEquipos],
  );

  return <EquipoContext.Provider value={value}>{children}</EquipoContext.Provider>;
};

export const useEquipo = () => {
  const context = useContext(EquipoContext);
  if (!context) {
    throw new Error('useEquipo debe utilizarse dentro de EquipoProvider');
  }
  return context;
};
