import { useMemo, useState } from 'react';
import { esSoloDia, fechaDePartido } from '../../../shared/utils/fechaPartido';
import { useNavigate } from 'react-router-dom';
import ModalBase from '../../../shared/components/ModalBase/ModalBase';
import CalendarioSemanal, { lunesDe, type EventoCalendario } from '../../../shared/features/calendario/CalendarioSemanal';
import EntrenamientoRespuestaCard from '../../entrenamientos/components/EntrenamientoRespuestaCard';
import { admiteRespuesta, type MiEntrenamiento } from '../../entrenamientos/services/entrenamientoService';
import type { PartidoMapeado } from '../../partidos/services/partidoService';

type Props = {
  entrenamientos: MiEntrenamiento[];
  partidosPorEquipo: Record<string, PartidoMapeado[]>;
  /** `null` = todos mis equipos. */
  equipoId: string | null;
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

/** La semana del jugador: entrenamientos (se responde desde acá) y partidos de sus equipos. */
const CalendarioSection = ({ entrenamientos, partidosPorEquipo, equipoId, cargando, onRespuesta }: Props) => {
  const navigate = useNavigate();
  const [semana, setSemana] = useState(() => lunesDe(new Date()));
  const [abierto, setAbierto] = useState<string | null>(null);
  const entrenamiento = entrenamientos.find((e) => e._id === abierto) ?? null;

  const eventos = useMemo<EventoCalendario[]>(() => {
    const deEntrenamientos = entrenamientos
      .filter((e) => !equipoId || e.equipo?._id === equipoId)
      .map((e): EventoCalendario => ({
        id: e._id,
        inicio: new Date(e.fecha),
        titulo: e.titulo || 'Entrenamiento',
        detalle: (equipoId ? e.lugar : e.equipo?.nombre) || undefined,
        tono: 'entrenamiento',
        semanal: e.semanal,
        cancelado: e.estado === 'cancelado',
        marca: marcaDe(e),
        onClick: () => setAbierto(e._id),
      }));
    // Un partido entre dos equipos míos viene en las dos listas: se muestra una vez.
    const partidos = new Map(
      Object.entries(partidosPorEquipo)
        .filter(([id]) => !equipoId || id === equipoId)
        .flatMap(([, lista]) => lista.map((p) => [p.id, p] as const)),
    );
    const dePartidos = [...partidos.values()].flatMap((p): EventoCalendario[] => {
      const inicio = fechaDePartido(p.fechaISO);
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
    return [...deEntrenamientos, ...dePartidos];
  }, [entrenamientos, partidosPorEquipo, equipoId, navigate]);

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
