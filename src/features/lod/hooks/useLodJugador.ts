import { useCallback, useEffect, useState } from 'react';
import { getLodDeJugador } from '../services/lodJugadorService';
import type { LodJugador } from '../utils/lodJugador';

/** Rankings, partidos y lobbies LoD del jugador. Nunca devuelve los del jugador anterior. */
export const useLodJugador = (jugadorId: string | undefined) => {
  const [estado, setEstado] = useState<{ jugadorId?: string; datos: LodJugador | null; error: boolean }>({ datos: null, error: false });
  const [intento, setIntento] = useState(0);

  useEffect(() => {
    if (!jugadorId) return;
    let vigente = true;
    setEstado({ jugadorId, datos: null, error: false });
    getLodDeJugador(jugadorId)
      .then((datos) => vigente && setEstado({ jugadorId, datos, error: false }))
      .catch((err) => {
        console.error(err);
        if (vigente) setEstado({ jugadorId, datos: null, error: true });
      });
    return () => {
      vigente = false;
    };
  }, [jugadorId, intento]);

  const recargar = useCallback(() => setIntento((n) => n + 1), []);
  const delActual = estado.jugadorId === jugadorId;
  const datos = delActual ? estado.datos : null;
  const error = delActual && estado.error;
  return { datos, error, cargando: Boolean(jugadorId) && !datos && !error, recargar };
};
