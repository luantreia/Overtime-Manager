import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { getEquiposDelJugador } from '../../features/jugadores/services/jugadorEquipoService';
import { useJugador } from './JugadorContext';
import type { Equipo } from '../../types';

/**
 * Equipos del jugador seleccionado (no de la cuenta). Va montado dentro de JugadorProvider,
 * así que cambiar de jugador en PlayerSelector recarga la lista y resetea el equipo.
 *
 * Nunca se expone la lista de un jugador anterior: el estado guarda a qué jugador pertenece y
 * los valores derivados sólo se devuelven si coincide con el jugador actual.
 */
type EquipoContextValue = {
  equipos: Equipo[];
  equipoSeleccionado: Equipo | null;
  loading: boolean;
  error: boolean;
  seleccionarEquipo: (equipoId: string) => void;
  recargarEquipos: () => void;
};

type EstadoEquipos = {
  jugadorId: string | null;
  equipos: Equipo[];
  equipoId: string | null;
  loading: boolean;
  error: boolean;
};

const EquipoContext = createContext<EquipoContextValue | undefined>(undefined);

// Última elección por jugador: { [jugadorId]: equipoId }.
const STORAGE_KEY = 'overtime_equipo_por_jugador';

const leerElecciones = (): Record<string, string> => {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : {};
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
};

const guardarEleccion = (jugadorId: string, equipoId: string) => {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ ...leerElecciones(), [jugadorId]: equipoId }));
  } catch {
    // Storage lleno o bloqueado: la selección sigue vigente en memoria.
  }
};

const SIN_EQUIPOS: Equipo[] = [];
const ESTADO_VACIO: EstadoEquipos = { jugadorId: null, equipos: [], equipoId: null, loading: false, error: false };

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
    setEstado({ jugadorId, equipos: [], equipoId: null, loading: true, error: false });

    getEquiposDelJugador(jugadorId, { soloVigentes: true })
      .then((lista) => {
        if (cancelado) return;
        const guardado = leerElecciones()[jugadorId];
        const equipoId = lista.find((e) => e.id === guardado)?.id ?? lista[0]?.id ?? null;
        setEstado({ jugadorId, equipos: lista, equipoId, loading: false, error: false });
      })
      .catch((err) => {
        if (cancelado) return;
        console.error('Error cargando equipos del jugador', err);
        setEstado({ jugadorId, equipos: [], equipoId: null, loading: false, error: true });
      });

    return () => {
      cancelado = true;
    };
  }, [jugadorId, recarga]);

  // Sólo valores del jugador actual: si el estado todavía es de otro jugador, no hay equipos.
  const delJugadorActual = estado.jugadorId === jugadorId;
  const equipos = delJugadorActual ? estado.equipos : SIN_EQUIPOS;
  const equipoSeleccionado = delJugadorActual
    ? equipos.find((e) => e.id === estado.equipoId) ?? null
    : null;
  const loading = jugadorId !== null && (!delJugadorActual || estado.loading);
  const error = delJugadorActual && estado.error;

  const seleccionarEquipo = useCallback(
    (equipoId: string) => {
      if (!jugadorId) return;
      if (!estado.equipos.some((e) => e.id === equipoId)) return;
      setEstado((prev) => (prev.jugadorId === jugadorId ? { ...prev, equipoId } : prev));
      guardarEleccion(jugadorId, equipoId);
    },
    [jugadorId, estado.equipos],
  );

  const recargarEquipos = useCallback(() => setRecarga((n) => n + 1), []);

  const value = useMemo(
    () => ({ equipos, equipoSeleccionado, loading, error, seleccionarEquipo, recargarEquipos }),
    [equipos, equipoSeleccionado, loading, error, seleccionarEquipo, recargarEquipos],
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
