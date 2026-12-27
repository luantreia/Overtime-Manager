import React, { useState } from 'react';
import { NotificacionesPanel } from '../../../shared/features/notificaciones/components/NotificacionesPanel';
import {
  SCOPE_BANDEJA_JUGADOR,
  TIPOS_BANDEJA_JUGADOR,
} from '../../../shared/features/notificaciones/bandeja';

type Pestana = 'recibidas' | 'mias';

const PESTANAS: { id: Pestana; label: string; scope: 'aprobables' | 'related' }[] = [
  { id: 'recibidas', label: 'Para resolver', scope: SCOPE_BANDEJA_JUGADOR },
  { id: 'mias', label: 'Mis solicitudes', scope: 'related' },
];

export default function NotificacionesPage() {
  const [pestana, setPestana] = useState<Pestana>('recibidas');
  const actual = PESTANAS.find((p) => p.id === pestana) ?? PESTANAS[0];

  return (
    <div className="space-y-4">
      <div role="tablist" aria-label="Vistas de notificaciones" className="flex gap-2">
        {PESTANAS.map((p) => (
          <button
            key={p.id}
            type="button"
            role="tab"
            aria-selected={pestana === p.id}
            onClick={() => setPestana(p.id)}
            className={`min-h-11 flex-1 rounded-lg px-4 text-sm font-semibold sm:flex-none ${
              pestana === p.id
                ? 'bg-brand-600 text-white'
                : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
            }`}
          >
            {p.label}
          </button>
        ))}
      </div>

      {/* key: cada pestaña monta su panel, así el estado de filtros no se mezcla entre vistas. */}
      <NotificacionesPanel
        key={pestana}
        title="Notificaciones"
        description={
          pestana === 'recibidas'
            ? 'Contratos y reclamos de jugadores que podés aprobar o rechazar.'
            : 'Solicitudes que vos creaste y su estado.'
        }
        allowedTipos={TIPOS_BANDEJA_JUGADOR}
        entityType="none"
        scope={actual.scope}
        showCategoriaFilter={true}
        showEntidadFilter={false}
      />
    </div>
  );
}
