import { useEffect, useState } from 'react';
import {
  extractEquipoNombre,
  getPartidoDetallado,
  obtenerSetsDePartido,
  type PartidoDetallado,
  type SetPartido,
} from '../services/partidoService';
import { InvalidObjectIdError } from '../../../shared/utils/validateObjectId';
import { SolicitudButton } from '../../../shared/components/SolicitudButton/SolicitudButton';
import { extraerYoutubeId } from '../../../shared/utils/youtube';
import { formatFechaPartido } from '../../../shared/utils/fechaPartido';
import { SeccionEstadisticasSetASet } from './sections/SeccionEstadisticasSetASet';
import { etiquetaEstadoPartido, partidoTieneMarcador } from '../../../shared/utils/estadoPartido';

/** Mensaje para el usuario según el motivo por el que no se pudo cargar el partido. */
const mensajeErrorPartido = (err: unknown): string => {
  if (err instanceof InvalidObjectIdError) return 'El identificador del partido no es válido.';
  const status = (err as { status?: number } | null)?.status;
  if (status === 404) return 'Este partido no existe o ya no está disponible.';
  if (status === 403) return 'No tenés permiso para ver este partido.';
  return 'No pudimos obtener los datos del partido.';
};

/** El nombre guardado, salvo el de relleno («Local vs Visitante - Mixto - Foam») de los partidos viejos. */
const nombreGuardado = (nombre?: string | null) =>
  nombre && !/(^| - )Local vs | vs Visitante( - |$)/.test(nombre) ? nombre : null;

interface InformacionPartidoProps {
  /** `null` = nada que mostrar todavía. */
  partidoId: string | null;
}

/**
 * Contenido del detalle de un partido: datos, video y sets. Lo usan la ruta /partidos/:id y el
 * modal de la lista. No abre ni cierra nada: eso lo decide quien lo usa.
 */
export const InformacionPartido = ({ partidoId }: InformacionPartidoProps) => {
  const [partido, setPartido] = useState<PartidoDetallado | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [reintento, setReintento] = useState(0);

  useEffect(() => {
    if (!partidoId) {
      setPartido(null);
      setError(null);
      return;
    }

    let activo = true;
    const cargar = async () => {
      try {
        setLoading(true);
        setError(null);
        const detalle = await getPartidoDetallado(partidoId);
        if (!activo) return;
        setPartido(detalle);
      } catch (err) {
        if (!activo) return;
        console.error('Error al cargar información del partido:', err);
        setPartido(null);
        setError(mensajeErrorPartido(err));
      } finally {
        if (activo) setLoading(false);
      }
    };

    void cargar();
    return () => {
      activo = false;
    };
  }, [partidoId, reintento]);

  // Sets del partido (solo lectura), con su propio estado de carga y error.
  const [sets, setSets] = useState<SetPartido[]>([]);
  const [setsLoading, setSetsLoading] = useState(false);
  const [setsError, setSetsError] = useState<string | null>(null);
  const [reintentoSets, setReintentoSets] = useState(0);

  useEffect(() => {
    if (!partidoId) {
      setSets([]);
      setSetsError(null);
      return;
    }

    let activo = true;
    const cargarSets = async () => {
      try {
        setSetsLoading(true);
        setSetsError(null);
        const data = await obtenerSetsDePartido(partidoId);
        if (!activo) return;
        setSets(Array.isArray(data) ? data : []);
      } catch (err) {
        if (!activo) return;
        console.error('Error al cargar sets del partido:', err);
        setSets([]);
        setSetsError('No pudimos cargar los sets del partido.');
      } finally {
        if (activo) setSetsLoading(false);
      }
    };

    void cargarSets();
    return () => {
      activo = false;
    };
  }, [partidoId, reintentoSets]);

  const competencia = partido?.competencia;
  const nombreCompetencia =
    typeof competencia === 'string' ? 'Competencia asignada' : competencia?.nombre;

  const videoUrl = (partido as { videoUrl?: string } | null)?.videoUrl;

  if (!partidoId) {
    return <p className="text-sm text-slate-500">Seleccioná un partido para ver su información.</p>;
  }

  if (loading) {
    return (
      <div className="space-y-3" aria-busy="true">
        {Array.from({ length: 4 }).map((_, index) => (
          <div key={index} className="h-4 animate-pulse rounded bg-slate-200" />
        ))}
      </div>
    );
  }

  if (error) {
    return (
      <div className="space-y-3 rounded-lg border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700" role="alert">
        <p>{error}</p>
        <button
          type="button"
          onClick={() => setReintento((n) => n + 1)}
          className="rounded-lg bg-brand-600 inline-flex min-h-11 items-center px-4 text-sm font-semibold text-white hover:bg-brand-700"
        >
          Reintentar
        </button>
      </div>
    );
  }

  if (!partido) {
    return <p className="text-sm text-slate-500">Seleccioná un partido para ver su información.</p>;
  }

  return (
    <div className="space-y-4">
      {/* Hero: lo primero que el jugador busca (cuándo/cómo salió) queda arriba, sin bajar por la lista. */}
      <div className="rounded-xl bg-slate-50 px-3 py-4 text-center">
        <p className="text-xs font-bold uppercase tracking-wide text-muted">
          {etiquetaEstadoPartido(partido.estado)}
        </p>
        <div className="mt-2 grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-2">
          <p className="break-words text-sm font-semibold leading-tight text-slate-900">
            {extractEquipoNombre(partido.equipoLocal, 'Local')}
          </p>
          {partidoTieneMarcador(partido.estado) ? (
            <p className="text-3xl font-bold tabular-nums text-slate-900">
              {partido.marcadorLocal ?? 0}<span className="px-1 text-muted">-</span>{partido.marcadorVisitante ?? 0}
            </p>
          ) : (
            <p className="text-xl font-bold text-muted">VS</p>
          )}
          <p className="break-words text-sm font-semibold leading-tight text-slate-900">
            {extractEquipoNombre(partido.equipoVisitante, 'Visitante')}
          </p>
        </div>
        <p className="mt-3 text-xs text-slate-600">
          {partido.fechaConfirmada === false ? 'Fecha a confirmar' : partido.fecha ? formatFechaPartido(partido.fecha) : 'Sin fecha'}
        </p>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-xl font-bold">Información del partido</h2>
        <SolicitudButton
          contexto={{ contexto: 'partido', entidadId: partidoId }}
          prefillTipo="editarPartidoVideo"
          label="Solicitar video"
          variant="secondary"
        />
      </div>
      <dl className="grid grid-cols-1 gap-x-6 gap-y-2 text-sm sm:grid-cols-2">
        <div>
          <dt className="font-semibold text-slate-700">Nombre</dt>
          <dd>{nombreGuardado(partido.nombrePartido) ?? `${extractEquipoNombre(partido.equipoLocal, 'Local')} vs ${extractEquipoNombre(partido.equipoVisitante, 'Visitante')}`}</dd>
        </div>
        <div>
          <dt className="font-semibold text-slate-700">Ubicación</dt>
          <dd>{partido.ubicacion || 'No especificada'}</dd>
        </div>
        <div>
          <dt className="font-semibold text-slate-700">Modalidad</dt>
          <dd>{partido.modalidad || 'No especificada'}</dd>
        </div>
        <div>
          <dt className="font-semibold text-slate-700">Categoría</dt>
          <dd>{partido.categoria || 'No especificada'}</dd>
        </div>
        <div>
          <dt className="font-semibold text-slate-700">Competencia</dt>
          <dd>{nombreCompetencia || 'Sin competencia'}</dd>
        </div>
      </dl>
      {videoUrl && extraerYoutubeId(videoUrl) && (
        <p className="text-sm">
          <span className="font-semibold text-slate-700">Video:</span>{' '}
          <a href={videoUrl} target="_blank" rel="noreferrer" className="text-brand-600 hover:underline">
            Ver video
          </a>
        </p>
      )}
      <section className="space-y-3 border-t border-slate-200 pt-4" aria-labelledby="titulo-sets-partido">
        <h3 id="titulo-sets-partido" className="text-base font-semibold text-slate-900">Sets</h3>
        {setsLoading ? (
          <div className="space-y-2" aria-busy="true">
            {Array.from({ length: 2 }).map((_, index) => (
              <div key={index} className="h-12 animate-pulse rounded-lg bg-slate-200" />
            ))}
          </div>
        ) : setsError ? (
          <div className="space-y-3 rounded-lg border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700" role="alert">
            <p>{setsError}</p>
            <button
              type="button"
              onClick={() => setReintentoSets((n) => n + 1)}
              className="rounded-lg bg-brand-600 inline-flex min-h-11 items-center px-4 text-sm font-semibold text-white hover:bg-brand-700"
            >
              Reintentar
            </button>
          </div>
        ) : (
          <SeccionEstadisticasSetASet
            sets={sets}
            nombreLocal={extractEquipoNombre(partido.equipoLocal, 'Local')}
            nombreVisitante={extractEquipoNombre(partido.equipoVisitante, 'Visitante')}
          />
        )}
      </section>
    </div>
  );
};

export default InformacionPartido;
