import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useToast } from '../../../shared/components/Toast/ToastProvider';
import { JUGADOR_STORAGE_KEY, useJugador } from '../../../app/providers/JugadorContext';
import { getMiReclamo, reclamarJugador, type JugadorBusqueda, type ReclamoPendiente } from '../services/miJugadorService';

/**
 * El reclamo de la ficha propia. Una ficha libre queda vinculada en el momento y lleva al panel; si no,
 * `pendiente` dice qué falta. Al volver a la pestaña se consulta de nuevo: el email se confirma en otra.
 */
export const useReclamo = (activo = true) => {
  const navigate = useNavigate();
  const { addToast } = useToast();
  const { recargarJugadores } = useJugador();
  const [pendiente, setPendiente] = useState<ReclamoPendiente | null>(null);

  const entrarConFicha = useCallback(
    async (jugadorId: string) => {
      // recargarJugadores lee el id guardado: se deja elegido antes de recargar.
      localStorage.setItem(JUGADOR_STORAGE_KEY, jugadorId);
      await recargarJugadores();
      addToast({ type: 'success', title: '¡Tu ficha ya es tuya!', message: 'Acá están tus partidos y estadísticas.' });
      navigate('/dashboard', { replace: true });
    },
    [recargarJugadores, addToast, navigate],
  );

  useEffect(() => {
    if (!activo) return undefined;
    let vigente = true;
    // Si falla no se muestra nada: es información de más, buscar y reclamar siguen andando.
    getMiReclamo().then((r) => { if (vigente) setPendiente(r.pendiente); }).catch(() => {});
    return () => { vigente = false; };
  }, [activo]);

  // Sólo mientras espera algo. No al montar: recargar los jugadores vuelve a montar esta pantalla.
  useEffect(() => {
    if (!activo || !pendiente) return undefined;
    let ocupado = false;
    const revisar = async () => {
      if (ocupado || document.visibilityState === 'hidden') return;
      ocupado = true;
      try {
        const r = await getMiReclamo();
        setPendiente(r.pendiente);
        if (r.ficha) await entrarConFicha(r.ficha._id);
      } catch {
        // Se vuelve a intentar la próxima vez que vuelva a la pestaña.
      } finally {
        ocupado = false;
      }
    };
    const alVolver = () => void revisar();
    window.addEventListener('focus', alVolver);
    document.addEventListener('visibilitychange', alVolver);
    return () => {
      window.removeEventListener('focus', alVolver);
      document.removeEventListener('visibilitychange', alVolver);
    };
  }, [activo, pendiente, entrarConFicha]);

  const reclamar = useCallback(
    async (jugador: JugadorBusqueda, motivo?: string) => {
      const r = await reclamarJugador(jugador.id, motivo);
      if (r.vinculado) {
        await entrarConFicha(jugador.id);
        return;
      }
      setPendiente({
        jugadorId: jugador.id, nombre: jugador.nombre,
        faltaConfirmarEmail: Boolean(r.faltaConfirmarEmail), disputa: Boolean(r.disputa),
      });
      addToast({ type: 'success', title: 'Solicitud enviada' });
    },
    [entrarConFicha, addToast],
  );

  return { pendiente, reclamar };
};
