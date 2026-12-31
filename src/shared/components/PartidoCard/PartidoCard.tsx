import type { KeyboardEvent, MouseEvent, ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import type { Partido } from '../../../types';
import type { PartidoEstado } from '../../types/modelos.generado';
import { formatFechaPartido } from '../../utils/fechaPartido';
import { etiquetaEstadoPartido, partidoTieneMarcador } from '../../utils/estadoPartido';

export interface PartidoCardProps {
  partido: Partido;
  variante?: 'proximo' | 'resultado';
  actions?: ReactNode;
  onClick?: () => void;
  /** Ruta de detalle (p. ej. `/partidos/ID`). Hace la tarjeta entera clickeable, igual que `onClick`. */
  to?: string;
  /** Fila compacta (~72 px) para listas largas: sin escudos ni acciones. Opt-in; por defecto la tarjeta completa. */
  compacta?: boolean;
}

const clasesEstado: Record<PartidoEstado, string> = {
  programado: 'bg-slate-100 text-slate-600',
  en_juego: 'bg-amber-100 text-amber-700 animate-pulse',
  finalizado: 'bg-emerald-100 text-emerald-600',
  suspendido: 'bg-amber-100 text-amber-800',
  cancelado: 'bg-red-100 text-red-600',
};

const PartidoCard = ({ partido, variante = 'proximo', actions, onClick, to, compacta = false }: PartidoCardProps) => {
  const navigate = useNavigate();
  // `onClick` tiene prioridad; si no, `to` navega al detalle del partido.
  const alHacerClick = onClick ?? (to ? () => navigate(to) : undefined);

  const fechaTexto = partido.fechaAConfirmar
    ? 'Fecha a confirmar'
    : partido.fecha
    ? formatFechaPartido(partido.hora ? `${partido.fecha}T${partido.hora}` : partido.fecha)
    : 'Fecha no disponible';

  const estado: PartidoEstado = partido.estado ?? 'programado';
  const badge = { label: etiquetaEstadoPartido(estado), className: clasesEstado[estado] };
  const mostrarMarcador = partidoTieneMarcador(estado);

  // Los botones de acción (p. ej. "Datos") tienen su propio clic: la tarjeta no debe dispararse también.
  const venDeAcciones = (target: EventTarget) =>
    target instanceof HTMLElement && target.closest('[data-partido-acciones]') !== null;

  const handleClick = (event: MouseEvent<HTMLElement>) => {
    if (!alHacerClick || venDeAcciones(event.target)) return;
    alHacerClick();
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLElement>) => {
    if (!alHacerClick || venDeAcciones(event.target)) return;
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      alHacerClick();
    }
  };

  const renderEscudo = (equipo: any, fallback: string) => {
    if (equipo?.escudo) {
      return <img src={equipo.escudo} alt={equipo.nombre} className="h-12 w-12 object-contain" />;
    }
    return (
      <div className="flex h-12 w-12 items-center justify-center rounded-full bg-slate-100 text-lg font-bold text-muted">
        {equipo?.nombre?.charAt(0) || fallback}
      </div>
    );
  };

  if (compacta) {
    const nombreLocal = partido.equipoLocal?.nombre || 'Por definir';
    const nombreVisitante = partido.equipoVisitante?.nombre || partido.rival || 'Por definir';
    const TagCompacta = alHacerClick ? 'div' : 'article';
    return (
      <TagCompacta
        className={`flex w-full min-w-0 min-h-[72px] items-center gap-3 rounded-xl border border-slate-200 bg-white px-3 py-3 shadow-sm transition ${
          alHacerClick ? 'cursor-pointer hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500/40' : ''
        }`}
        onClick={handleClick}
        role={alHacerClick ? 'button' : undefined}
        aria-label={alHacerClick && to ? `Ver partido: ${nombreLocal} contra ${nombreVisitante}` : undefined}
        tabIndex={alHacerClick ? 0 : undefined}
        onKeyDown={handleKeyDown}
      >
        <div className="min-w-0 flex-1">
          <p className="truncate text-xs text-muted">
            {(partido.competencia?.nombre ?? 'Amistoso')} · {fechaTexto}
          </p>
          <p className="mt-0.5 truncate text-sm font-semibold text-slate-900">
            {nombreLocal} <span className="font-normal text-muted">vs</span> {nombreVisitante}
          </p>
        </div>
        <div className="flex shrink-0 flex-col items-end gap-1 whitespace-nowrap">
          {mostrarMarcador && (
            <span className="text-lg font-bold tabular-nums text-slate-900">
              {partido.marcadorLocal ?? 0}-{partido.marcadorVisitante ?? 0}
            </span>
          )}
          <span className={`inline-flex rounded-full px-2 py-0.5 text-2xs font-bold uppercase tracking-wide ${badge.className}`}>
            {badge.label}
          </span>
        </div>
      </TagCompacta>
    );
  }

  // Clickeable → div con rol de botón; si no, <article>. Un <article role="button"> no es válido
  // (axe: aria-allowed-role) y le borra al lector de pantalla la semántica de artículo igual.
  const Tag = alHacerClick ? 'div' : 'article';
  return (
    <Tag
      className={`flex flex-col rounded-xl border border-slate-200 bg-white shadow-sm transition overflow-hidden ${
        alHacerClick ? 'cursor-pointer hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500/40' : ''
      }`}
      onClick={handleClick}
      role={alHacerClick ? 'button' : undefined}
      aria-label={alHacerClick && to ? `Ver partido: ${partido.equipoLocal?.nombre ?? 'Por definir'} contra ${partido.equipoVisitante?.nombre ?? partido.rival ?? 'Por definir'}` : undefined}
      tabIndex={alHacerClick ? 0 : undefined}
      onKeyDown={handleKeyDown}
    >
      {/* Header: Competencia + Fecha + Estado */}
      <div className="flex items-center justify-between bg-slate-50/50 px-4 py-2 border-b border-slate-100">
        <div className="flex flex-col">
          <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
            {partido.competencia?.nombre ?? 'Amistoso'}
          </span>
          <span className="text-xs text-muted font-medium">
            {fechaTexto}
          </span>
        </div>
        <span className={`inline-flex rounded-full px-2 py-0.5 text-2xs font-bold uppercase tracking-wide ${badge.className}`}>
          {badge.label}
        </span>
      </div>

      {/* Body: Enfrentamiento */}
      <div className="flex items-center justify-between p-4 flex-1">
        {/* Local */}
        <div className="flex flex-col items-center gap-2 w-1/3 text-center">
          {renderEscudo(partido.equipoLocal, 'L')}
          <span className="text-sm font-semibold text-slate-900 line-clamp-2 leading-tight">
            {partido.equipoLocal?.nombre || 'Por definir'}
          </span>
        </div>

        {/* VS / Marcador */}
        <div className="flex flex-col items-center justify-center w-1/3">
          {mostrarMarcador ? (
            <div className="flex items-center gap-3 text-2xl font-bold text-slate-900">
              <span>{partido.marcadorLocal ?? 0}</span>
              <span className="text-muted">-</span>
              <span>{partido.marcadorVisitante ?? 0}</span>
            </div>
          ) : (
            <span className="text-xl font-bold text-muted">VS</span>
          )}
          {partido.escenario && (
            <span className="mt-1 text-2xs text-muted text-center line-clamp-1">
              {partido.escenario}
            </span>
          )}
        </div>

        {/* Visitante */}
        <div className="flex flex-col items-center gap-2 w-1/3 text-center">
          {renderEscudo(partido.equipoVisitante, 'V')}
          <span className="text-sm font-semibold text-slate-900 line-clamp-2 leading-tight">
            {partido.equipoVisitante?.nombre || partido.rival || 'Por definir'}
          </span>
        </div>
      </div>

      {/* Footer: Actions */}
      {actions && (
        // Los botones de la tarjeta no deben disparar también el clic de la tarjeta.
        <div
          data-partido-acciones
          className="border-t border-slate-100 bg-slate-50/30 px-4 py-3 flex justify-center sm:justify-end gap-2"
        >
          {actions}
        </div>
      )}
    </Tag>
  );
};

export default PartidoCard;
