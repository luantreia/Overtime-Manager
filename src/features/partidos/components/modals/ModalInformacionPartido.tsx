import { useEffect, useState } from 'react';
import ModalBase from '../../../../shared/components/ModalBase/ModalBase';
import {
  extractEquipoNombre,
  getPartidoDetallado,
  obtenerSetsDePartido,
  type PartidoDetallado,
  type SetPartido,
} from '../../services/partidoService';
import { InvalidObjectIdError } from '../../../../shared/utils/validateObjectId';
import { SolicitudButton } from '../../../../shared/components/SolicitudButton/SolicitudButton';
import { extraerYoutubeId } from '../../../../shared/utils/youtube';
import { formatDateTime } from '../../../../shared/utils/formatDate';
import { SeccionEstadisticasSetASet } from '../sections/SeccionEstadisticasSetASet';

interface ModalInformacionPartidoProps {
  partidoId: string | null;
  isOpen: boolean;
  onClose: () => void;
}

const ETIQUETAS_ESTADO: Record<string, string> = {
  programado: 'Programado',
  en_juego: 'En juego',
  finalizado: 'Finalizado',
  suspendido: 'Suspendido',
  cancelado: 'Cancelado',
};

const etiquetaEstado = (estado?: string): string =>
  estado ? ETIQUETAS_ESTADO[estado] ?? estado : 'Sin estado';

const ModalInformacionPartido = ({ partidoId, isOpen, onClose }: ModalInformacionPartidoProps) => {
  const [partido, setPartido] = useState<PartidoDetallado | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [reintento, setReintento] = useState(0);

  useEffect(() => {
    if (!isOpen || !partidoId) {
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
        setError(
          err instanceof InvalidObjectIdError
            ? 'El identificador del partido no es válido.'
            : 'No pudimos obtener los datos del partido.',
        );
      } finally {
        if (activo) setLoading(false);
      }
    };

    void cargar();
    return () => {
      activo = false;
    };
  }, [isOpen, partidoId, reintento]);

  // Sets del partido (solo lectura), con su propio estado de carga y error.
  const [sets, setSets] = useState<SetPartido[]>([]);
  const [setsLoading, setSetsLoading] = useState(false);
  const [setsError, setSetsError] = useState<string | null>(null);
  const [reintentoSets, setReintentoSets] = useState(0);

  useEffect(() => {
    if (!isOpen || !partidoId) {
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
  }, [isOpen, partidoId, reintentoSets]);

  const competencia = partido?.competencia;
  const nombreCompetencia =
    typeof competencia === 'string' ? 'Competencia asignada' : competencia?.nombre;

  const videoUrl = (partido as { videoUrl?: string } | null)?.videoUrl;

  let contenido;
  if (loading) {
    contenido = (
      <div className="space-y-3">
        {Array.from({ length: 4 }).map((_, index) => (
          <div key={index} className="h-4 animate-pulse rounded bg-slate-200" />
        ))}
      </div>
    );
  } else if (error) {
    contenido = (
      <div className="space-y-3 rounded-lg border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700" role="alert">
        <p>{error}</p>
        <button
          type="button"
          onClick={() => setReintento((n) => n + 1)}
          className="rounded-lg bg-brand-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-brand-700"
        >
          Reintentar
        </button>
      </div>
    );
  } else if (partido) {
    contenido = (
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-xl font-bold">Información del partido</h2>
          {partidoId && (
            <SolicitudButton
              contexto={{ contexto: 'partido', entidadId: partidoId }}
              prefillTipo="editarPartidoVideo"
              label="Solicitar video"
              variant="secondary"
            />
          )}
        </div>
        <dl className="grid grid-cols-1 gap-x-6 gap-y-2 text-sm sm:grid-cols-2">
          <div>
            <dt className="font-semibold text-slate-700">Nombre</dt>
            <dd>{partido.nombrePartido || 'Sin nombre'}</dd>
          </div>
          <div>
            <dt className="font-semibold text-slate-700">Fecha y hora</dt>
            <dd>{partido.fecha ? formatDateTime(partido.fecha) : 'Sin fecha'}</dd>
          </div>
          <div>
            <dt className="font-semibold text-slate-700">Ubicación</dt>
            <dd>{partido.ubicacion || 'No especificada'}</dd>
          </div>
          <div>
            <dt className="font-semibold text-slate-700">Estado</dt>
            <dd>{etiquetaEstado(partido.estado)}</dd>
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
          <div>
            <dt className="font-semibold text-slate-700">Marcador</dt>
            <dd>
              {partido.marcadorLocal ?? 0} - {partido.marcadorVisitante ?? 0}
            </dd>
          </div>
        </dl>
        {videoUrl && extraerYoutubeId(videoUrl) && (
          <p className="text-sm">
            <span className="font-semibold text-slate-700">Video:</span>{' '}
            <a
              href={videoUrl}
              target="_blank"
              rel="noreferrer"
              className="text-brand-600 hover:underline"
            >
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
                className="rounded-lg bg-brand-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-brand-700"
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
  } else {
    contenido = <p className="text-sm text-slate-500">Seleccioná un partido para ver su información.</p>;
  }

  return (
    <ModalBase
      isOpen={isOpen}
      onClose={onClose}
      title="Detalles del partido"
      subtitle="Información del partido"
      size="lg"
      bodyClassName="p-0"
    >
      <div className="px-6 pb-6">{contenido}</div>
    </ModalBase>
  );
};

export default ModalInformacionPartido;
