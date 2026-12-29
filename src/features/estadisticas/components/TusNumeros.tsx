import { useEffect, useMemo, useState } from 'react';
import { useJugador } from '../../../app/providers/JugadorContext';
import { useMisNumeros } from '../hooks/useMisNumeros';
import { useResumenJugador } from '../hooks/useResumenJugador';
import { getPartidosDisponibles, type PartidoRef } from '../services/misNumerosService';
import { unificarPartidos } from '../utils/misPartidos';
import EditorMisNumeros from './EditorMisNumeros';
import PartidoEstadisticaCard from './PartidoEstadisticaCard';

/**
 * Tus números en un partido: verlos, cargarlos y aportarlos al DT. No aparece si el partido no es
 * tuyo o todavía no se jugó.
 */
const TusNumeros = ({ partidoId }: { partidoId: string }) => {
  const { jugadorSeleccionado } = useJugador();
  const jugadorId = jugadorSeleccionado?.id ?? '';
  const resumen = useResumenJugador(jugadorId);
  const mis = useMisNumeros(jugadorId);
  const [cargable, setCargable] = useState<{ jugadorId: string; partido: PartidoRef | null }>({ jugadorId: '', partido: null });

  useEffect(() => {
    if (!jugadorId) return;
    let vigente = true;
    getPartidosDisponibles(jugadorId)
      .then((lista) => vigente && setCargable({ jugadorId, partido: lista.find((p) => p._id === partidoId) ?? null }))
      .catch((err) => console.error(err));
    return () => {
      vigente = false;
    };
  }, [jugadorId, partidoId]);

  const fila = useMemo(() => {
    const conDatos = unificarPartidos(resumen.filas, mis.filas).find((f) => f.id === partidoId);
    if (conDatos) return conDatos;
    if (cargable.jugadorId !== jugadorId || !cargable.partido) return null;
    return unificarPartidos([], [{ partido: cargable.partido, oficial: null, equipo: null, propia: null }])[0];
  }, [resumen.filas, mis.filas, cargable, jugadorId, partidoId]);

  if (!jugadorId) return null;
  if (resumen.error || mis.errorCarga) {
    return (
      <div role="alert" className="flex items-center justify-between gap-3 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-2 text-sm text-rose-800">
        No pudimos cargar tus números de este partido.
        <button
          type="button"
          onClick={() => {
            resumen.recargar();
            void mis.recargar();
          }}
          className="min-h-[44px] shrink-0 font-semibold underline"
        >
          Reintentar
        </button>
      </div>
    );
  }
  // Hasta que llegan las dos partes no se sabe si ya hay números: ofrecer «Cargar» sería apurado.
  if (!fila || resumen.cargando || (mis.cargando && !mis.filas.length)) return null;
  return (
    <>
      <PartidoEstadisticaCard fila={fila} mis={mis} />
      <EditorMisNumeros mis={mis} />
    </>
  );
};

export default TusNumeros;
