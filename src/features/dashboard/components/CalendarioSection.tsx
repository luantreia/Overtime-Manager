import { useMemo, useState } from 'react';
import { esSoloDia, fechaDePartido } from '../../../shared/utils/fechaPartido';
import { useNavigate } from 'react-router-dom';
import ModalBase from '../../../shared/components/ModalBase/ModalBase';
import CalendarioSemanal, { lunesDe, type EventoCalendario } from '../../../shared/features/calendario/CalendarioSemanal';
import EntrenamientoRespuestaCard from '../../entrenamientos/components/EntrenamientoRespuestaCard';
import { admiteRespuesta, type MiEntrenamiento } from '../../entrenamientos/services/entrenamientoService';
import type { PartidoMapeado } from '../../partidos/services/partidoService';
import { conSigno, type EventoLod } from '../../lod/utils/lodJugador';

type Props = {
  entrenamientos: MiEntrenamiento[];
  partidosPorEquipo: Record<string, PartidoMapeado[]>;
  /** Partidos LoD y lobbies de La Plaza. */
  lod: EventoLod[];
  cargando: boolean;
  onRespuesta: (id: string, respuesta: MiEntrenamiento['respuesta']) => void;
};

const marcaDe = (e: MiEntrenamiento): EventoCalendario['marca'] => {
  if (e.estado === 'realizado') {
    if (e.asistencia === 'presente' || e.asistencia === 'tarde') return { texto: 'Fuiste', tono: 'bien' };
    return e.asistencia === 'ausente' ? { texto: 'Faltaste', tono: 'mal' } : undefined;
  }
  if (e.respuesta === 'voy') return { texto: 'Vas', tono: 'bien' };
  if (e.respuesta === 'no_voy') return { texto: 'No vas', tono: 'mal' };
  return admiteRespuesta(e) ? { texto: '¿Vas?', tono: 'pendiente' } : undefined;
};

/**
 * La semana del jugador con todo junto: entrenamientos (se responde desde acá), partidos de todos
 * sus equipos y LoD. No depende del selector, para no tener que ir cambiando a ver qué hay.
 */
const CalendarioSection = ({ entrenamientos, partidosPorEquipo, lod, cargando, onRespuesta }: Props) => {
  const navigate = useNavigate();
  const [semana, setSemana] = useState(() => lunesDe(new Date()));
  const [abierto, setAbierto] = useState<string | null>(null);
  const entrenamiento = entrenamientos.find((e) => e._id === abierto) ?? null;

  const eventos = useMemo<EventoCalendario[]>(() => {
    const deEntrenamientos = entrenamientos
      .map((e): EventoCalendario => ({
        id: e._id,
        inicio: new Date(e.fecha),
        titulo: e.titulo || 'Entrenamiento',
        detalle: [e.equipo?.nombre, e.lugar].filter(Boolean).join(' · ') || undefined,
        tono: 'entrenamiento',
        semanal: e.semanal,
        cancelado: e.estado === 'cancelado',
        marca: marcaDe(e),
        onClick: () => setAbierto(e._id),
      }));
    // Un partido entre dos equipos míos viene en las dos listas: se muestra una vez.
    const partidos = new Map(
      Object.entries(partidosPorEquipo)
        .flatMap(([, lista]) => lista.map((p) => [p.id, p] as const)),
    );
    const dePartidos = [...partidos.values()].flatMap((p): EventoCalendario[] => {
      const inicio = p.fechaAConfirmar ? null : fechaDePartido(p.fechaISO);
      return inicio ? [{
      id: p.id,
      inicio,
      sinHora: esSoloDia(p.fechaISO),
      titulo: `${p.equipoLocal?.nombre ?? 'Local'} vs ${p.equipoVisitante?.nombre ?? 'Visitante'}`,
      detalle: p.competencia?.nombre ?? 'Partido',
      tono: 'partido',
      cancelado: p.estado === 'cancelado',
      onClick: () => navigate(`/partidos/${p.id}`),
      }] : [];
    });
    // Uno rankeado jugado con un equipo mío ya vino arriba.
    const deLod = lod.filter((e) => !partidos.has(e.id)).map((e): EventoCalendario => ({
      id: e.id,
      inicio: e.momento,
      sinHora: e.sinHora,
      titulo: e.titulo,
      detalle: e.detalle,
      tono: 'partido',
      cancelado: e.cancelado,
      marca: e.delta !== null ? { texto: `${conSigno(e.delta)} de rating`, tono: e.delta < 0 ? 'mal' : 'bien' } : undefined,
      onClick: () => navigate(e.to),
    }));
    return [...deEntrenamientos, ...dePartidos, ...deLod];
  }, [entrenamientos, partidosPorEquipo, lod, navigate]);

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-3 shadow-sm sm:p-4" aria-labelledby="titulo-semana">
      <h2 id="titulo-semana" className="mb-2 text-lg font-semibold text-slate-900">Tu semana</h2>
      <CalendarioSemanal
        semana={semana}
        onSemana={setSemana}
        eventos={eventos}
        cargando={cargando && eventos.length === 0}
        vacio="Esta semana no tenés entrenamientos ni partidos."
      />
      {entrenamiento && (
        <ModalBase isOpen onClose={() => setAbierto(null)} title="Entrenamiento" size="md" bodyClassName="p-4">
          <EntrenamientoRespuestaCard entrenamiento={entrenamiento} onCambio={onRespuesta} />
        </ModalBase>
      )}
    </section>
  );
};

export default CalendarioSection;
