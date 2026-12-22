import { useEffect, useState } from 'react';
import { TrophyIcon } from '@heroicons/react/24/outline';
import { usePageTitle } from '../../../shared/hooks/usePageTitle';
import { LoadingSpinner } from '../../../shared/components/LoadingSpinner';
import { authFetch } from '../../../shared/utils/authFetch';
import { formatDate } from '../../../shared/utils/formatDate';
import { PUBLIC_URL } from '../../perfil/appsUrls';

interface CompetenciaLoD {
  _id: string;
  nombre: string;
  descripcion?: string;
  estado?: string;
  fechaInicio?: string;
  fechaFin?: string;
  rankedEnabled?: boolean;
  organizacion?: { nombre?: string };
}

const ESTADO: Record<string, { label: string; className: string }> = {
  programada: { label: 'Próxima', className: 'bg-sky-100 text-sky-700' },
  en_creacion: { label: 'Próxima', className: 'bg-sky-100 text-sky-700' },
  en_curso: { label: 'En curso', className: 'bg-emerald-100 text-emerald-700' },
  finalizada: { label: 'Finalizada', className: 'bg-slate-100 text-slate-600' },
  cancelada: { label: 'Cancelada', className: 'bg-red-50 text-red-700' },
};

/**
 * Competencias con ranking LoD. Viven en Manager porque acá está el usuario con sesión: es el
 * lugar para sumarse a una competencia. El detalle (fixture, tabla, leaderboard) sigue siendo
 * público y se abre en el sitio público.
 */
export default function CompetenciasLoDPage() {
  usePageTitle('Competencias LoD');
  const [competencias, setCompetencias] = useState<CompetenciaLoD[]>([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState(false);

  useEffect(() => {
    let vivo = true;
    authFetch<CompetenciaLoD[]>('/competencias')
      .then((todas) => {
        if (vivo) setCompetencias(todas.filter((c) => c.rankedEnabled === true));
      })
      .catch(() => {
        if (vivo) setError(true);
      })
      .finally(() => {
        if (vivo) setCargando(false);
      });
    return () => {
      vivo = false;
    };
  }, []);

  if (cargando) return <LoadingSpinner message="Cargando competencias rankeadas..." />;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-black tracking-tight text-slate-900">Competencias LoD</h1>
        <p className="mt-0.5 text-sm text-slate-500">Competencias con ranking verificado de League of Dodgeball</p>
      </div>

      {error && (
        <div role="alert" className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          No pudimos cargar las competencias. Probá de nuevo en un rato.
        </div>
      )}

      {!error && competencias.length === 0 ? (
        <div className="flex flex-col items-center justify-center gap-4 rounded-2xl border-2 border-dashed border-slate-200 bg-white py-20 text-center">
          <TrophyIcon className="h-12 w-12 text-muted" aria-hidden="true" />
          <div>
            <p className="text-base font-semibold text-slate-700">Sin competencias rankeadas activas</p>
            <p className="mt-1 text-sm text-muted">Todavía no hay competencias con ranking LoD habilitado.</p>
          </div>
        </div>
      ) : (
        <ul className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {competencias.map((c) => {
            const estado = ESTADO[c.estado ?? ''] ?? ESTADO.programada;
            return (
              <li key={c._id} className="flex flex-col rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <h2 className="truncate text-base font-bold text-slate-900">{c.nombre}</h2>
                    {c.organizacion?.nombre && (
                      <p className="mt-0.5 truncate text-xs font-medium text-brand-600">{c.organizacion.nombre}</p>
                    )}
                  </div>
                  <span className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-semibold ${estado.className}`}>
                    {estado.label}
                  </span>
                </div>
                {c.descripcion && <p className="mt-3 line-clamp-2 text-xs text-slate-500">{c.descripcion}</p>}
                {(c.fechaInicio || c.fechaFin) && (
                  <p className="mt-3 text-xs text-slate-500">
                    {c.fechaInicio && <>Inicio: {formatDate(c.fechaInicio)}</>}
                    {c.fechaInicio && c.fechaFin && ' · '}
                    {c.fechaFin && <>Fin: {formatDate(c.fechaFin)}</>}
                  </p>
                )}
                <a
                  href={`${PUBLIC_URL}/competencias/${c._id}`}
                  target="_blank"
                  rel="noreferrer"
                  className="mt-4 self-start rounded-lg bg-brand-600 px-3 py-1.5 text-sm font-semibold text-white hover:bg-brand-700"
                >
                  Ver detalles
                </a>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
