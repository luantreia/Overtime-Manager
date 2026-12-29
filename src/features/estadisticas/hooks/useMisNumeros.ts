import { useCallback, useEffect, useState } from 'react';
import { useToast } from '../../../shared/components/Toast/ToastProvider';
import {
  aportarAlEquipo,
  crearMiPlanilla,
  eliminarMiPlanilla,
  getMisNumeros,
  getPartidosDisponibles,
  guardarMisNumeros,
  retirarAporte,
  type FilaMisNumeros,
  type PartidoRef,
  type Totales,
} from '../services/misNumerosService';

const VACIO: Totales = { throws: 0, hits: 0, outs: 0, catches: 0 };

export interface EdicionMisNumeros {
  planillaId: string;
  partido: PartidoRef;
  totales: Totales;
  notas: string;
}

/**
 * Datos y acciones de "Mis números" (la planilla propia del jugador). La lista unificada de
 * estadísticas los usa; no tiene UI propia.
 */
export const useMisNumeros = (jugadorId: string) => {
  const { addToast } = useToast();
  const [filas, setFilas] = useState<FilaMisNumeros[]>([]);
  const [cargando, setCargando] = useState(false);
  const [errorCarga, setErrorCarga] = useState(false);
  const [editando, setEditando] = useState<EdicionMisNumeros | null>(null);
  const [eligiendoPartido, setEligiendoPartido] = useState(false);
  const [disponibles, setDisponibles] = useState<Array<PartidoRef & { miEquipo: string }>>([]);
  const [ocupado, setOcupado] = useState(false);

  const avisarError = useCallback(
    (e: unknown, fallback: string) =>
      addToast({ type: 'error', title: 'Error', message: e instanceof Error ? e.message : fallback }),
    [addToast],
  );

  const recargar = useCallback(async () => {
    setErrorCarga(false);
    // Al abrir la página el jugador todavía no se conoce: no hay nada que pedir.
    if (!jugadorId) return;
    setCargando(true);
    try {
      setFilas(await getMisNumeros(jugadorId));
    } catch (e) {
      setErrorCarga(true);
      avisarError(e, 'No pudimos cargar tus números');
    } finally {
      setCargando(false);
    }
  }, [jugadorId, avisarError]);

  useEffect(() => {
    // Al cambiar de jugador no se muestran las planillas del anterior.
    setFilas([]);
    void recargar();
  }, [recargar]);

  const abrirElegirPartido = async () => {
    setEligiendoPartido(true);
    try {
      setDisponibles(await getPartidosDisponibles(jugadorId));
    } catch (e) {
      avisarError(e, 'No pudimos cargar tus partidos');
    }
  };

  const empezarEn = async (partido: PartidoRef) => {
    setOcupado(true);
    try {
      const { planillaId } = await crearMiPlanilla(partido._id, jugadorId);
      setEligiendoPartido(false);
      setEditando({ planillaId, partido, totales: { ...VACIO }, notas: '' });
      void recargar();
    } catch (e) {
      avisarError(e, 'No pudimos abrir tu planilla');
    } finally {
      setOcupado(false);
    }
  };

  const guardar = async () => {
    if (!editando) return;
    setOcupado(true);
    try {
      await guardarMisNumeros(editando.planillaId, { ...editando.totales, notas: editando.notas });
      addToast({ type: 'success', title: 'Guardado', message: 'Tus números quedaron guardados.' });
      setEditando(null);
      void recargar();
    } catch (e) {
      avisarError(e, 'No pudimos guardar');
    } finally {
      setOcupado(false);
    }
  };

  const accion = async (fn: () => Promise<unknown>, ok: string) => {
    setOcupado(true);
    try {
      await fn();
      addToast({ type: 'success', title: 'Listo', message: ok });
      void recargar();
    } catch (e) {
      avisarError(e, 'No se pudo completar la acción');
    } finally {
      setOcupado(false);
    }
  };

  const editarPlanilla = (filaPartido: PartidoRef, planillaId: string, totales: Totales, notas: string) =>
    setEditando({ planillaId, partido: filaPartido, totales: { ...totales }, notas });

  const borrarEdicion = () => {
    if (!editando) return;
    const id = editando.planillaId;
    setEditando(null);
    void accion(() => eliminarMiPlanilla(id), 'Borraste tu planilla de ese partido.');
  };

  const aportar = (planillaId: string) =>
    accion(() => aportarAlEquipo(planillaId), 'Le ofreciste tus números al cuerpo técnico.');

  const retirar = (planillaId: string) =>
    accion(() => retirarAporte(planillaId), 'Retiraste el aporte.');

  return {
    filas,
    cargando,
    errorCarga,
    recargar,
    ocupado,
    editando,
    setEditando,
    eligiendoPartido,
    setEligiendoPartido,
    disponibles,
    abrirElegirPartido,
    empezarEn,
    guardar,
    editarPlanilla,
    borrarEdicion,
    aportar,
    retirar,
  };
};

export type MisNumerosApi = ReturnType<typeof useMisNumeros>;
