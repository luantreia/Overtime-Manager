import { useEffect, useState } from 'react';
import { useAvisos } from '../hooks/useAvisos';
import type { Aviso } from '../services/avisosService';

const DURACION_MS = 6000;

/**
 * Aviso que llega en vivo: un recuadro discreto que se va solo. La región es `aria-live="polite"`
 * y siempre está en el DOM, así el lector de pantalla anuncia cada aviso nuevo sin robar el foco.
 * No tiene animación: el cambio es un aparecer/desaparecer, que respeta reducir movimiento.
 */
export default function AvisoEnVivo() {
  const { nuevo, noLeidas } = useAvisos();
  const [visible, setVisible] = useState<Aviso | null>(null);

  useEffect(() => {
    if (!nuevo) return;
    setVisible(nuevo.aviso);
    const temporizador = window.setTimeout(() => setVisible(null), DURACION_MS);
    return () => window.clearTimeout(temporizador);
  }, [nuevo]);

  return (
    <div
      role="status"
      aria-live="polite"
      className="pointer-events-none fixed inset-x-0 bottom-[calc(4.5rem+env(safe-area-inset-bottom))] z-40 flex justify-center px-4 sm:bottom-auto sm:top-24"
    >
      {visible ? (
        <div className="pointer-events-auto w-full max-w-sm rounded-xl border border-slate-200 bg-white px-4 py-3 shadow-card">
          <p className="text-xs font-semibold uppercase tracking-wide text-brand-600">Aviso nuevo</p>
          <p className="mt-0.5 text-sm font-semibold text-slate-900">{visible.titulo}</p>
          {visible.mensaje ? <p className="mt-0.5 text-sm text-slate-600">{visible.mensaje}</p> : null}
          <p className="mt-1 text-xs text-slate-500">
            {noLeidas === 1 ? 'Tenés 1 sin leer' : `Tenés ${noLeidas} sin leer`}
          </p>
        </div>
      ) : null}
    </div>
  );
}
