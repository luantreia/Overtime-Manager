import { useCallback, useEffect, useState } from 'react';
import { getResumenEstadisticasJugador } from '../services/estadisticasService';
import type { FilaResumenPartido } from '../utils/misPartidos';

const VACIO: FilaResumenPartido[] = [];

/** Una fila por partido con estadísticas del jugador. Nunca devuelve las del jugador anterior. */
export const useResumenJugador = (jugadorId: string) => {
  const [estado, setEstado] = useState<{ jugadorId: string; filas: FilaResumenPartido[] | null; error: boolean }>({ jugadorId: '', filas: null, error: false });
  const [intento, setIntento] = useState(0);

  useEffect(() => {
    if (!jugadorId) return;
    let vigente = true;
    setEstado({ jugadorId, filas: null, error: false });
    getResumenEstadisticasJugador(jugadorId)
      .then((datos) => vigente && setEstado({ jugadorId, filas: datos?.estadisticasPorPartido ?? [], error: false }))
      .catch((err) => {
        console.error(err);
        if (vigente) setEstado({ jugadorId, filas: null, error: true });
      });
    return () => {
      vigente = false;
    };
  }, [jugadorId, intento]);

  const recargar = useCallback(() => setIntento((n) => n + 1), []);
  const actual = estado.jugadorId === jugadorId ? estado : null;
  const error = Boolean(actual?.error);
  return { filas: actual?.filas ?? VACIO, error, cargando: Boolean(jugadorId) && !actual?.filas && !error, recargar };
};
