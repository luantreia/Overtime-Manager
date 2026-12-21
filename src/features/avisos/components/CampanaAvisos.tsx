import { useEffect, useId, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { BellIcon } from '@heroicons/react/24/outline';
import {
  marcarAvisoComoLeido,
  marcarTodosComoLeidos,
  refrescarAvisos,
  useAvisos,
} from '../hooks/useAvisos';
import type { Aviso } from '../services/avisosService';
import { tiempoRelativo } from '../utils/tiempoRelativo';
import { DT_URL } from '../../perfil/appsUrls';

const urlAvisoDt = (aviso: Aviso) => `${DT_URL.replace(/\/$/, '')}${aviso.link || ''}`;

/**
 * Campana de avisos con su panel (últimos 10). Es un desplegable, no un modal: se cierra con
 * Escape o con un clic afuera, y Escape devuelve el foco al botón.
 */
export default function CampanaAvisos() {
  const { noLeidas, ultimos } = useAvisos();
  const [abierto, setAbierto] = useState(false);
  const navigate = useNavigate();
  const contenedorRef = useRef<HTMLDivElement>(null);
  const botonRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const tituloId = useId();

  useEffect(() => {
    if (!abierto) return;
    refrescarAvisos();
    panelRef.current?.focus();

    const alTeclear = (evento: KeyboardEvent) => {
      if (evento.key === 'Escape') {
        setAbierto(false);
        botonRef.current?.focus();
      }
    };
    const alHacerClic = (evento: MouseEvent) => {
      if (!contenedorRef.current?.contains(evento.target as Node)) setAbierto(false);
    };

    document.addEventListener('keydown', alTeclear);
    document.addEventListener('mousedown', alHacerClic);
    return () => {
      document.removeEventListener('keydown', alTeclear);
      document.removeEventListener('mousedown', alHacerClic);
    };
  }, [abierto]);

  const etiqueta = noLeidas > 0 ? `Avisos, ${noLeidas} sin leer` : 'Avisos';

  const abrirAviso = (aviso: Aviso) => {
    void marcarAvisoComoLeido(aviso._id);
    if (aviso.link) {
      setAbierto(false);
      navigate(aviso.link);
    }
  };

  return (
    <div ref={contenedorRef} className="relative">
      <button
        ref={botonRef}
        type="button"
        onClick={() => setAbierto((v) => !v)}
        aria-label={etiqueta}
        aria-haspopup="dialog"
        aria-expanded={abierto}
        className="relative inline-flex h-10 w-10 items-center justify-center rounded-lg text-slate-600 transition hover:bg-slate-100 hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500"
      >
        <BellIcon className="h-6 w-6" aria-hidden="true" />
        {noLeidas > 0 ? (
          <span
            aria-hidden="true"
            className="absolute -right-0.5 -top-0.5 inline-flex min-w-[1.25rem] items-center justify-center rounded-full bg-brand-600 px-1 text-2xs font-semibold text-white"
          >
            {noLeidas > 99 ? '99+' : noLeidas}
          </span>
        ) : null}
      </button>

      {abierto ? (
        <div
          ref={panelRef}
          role="dialog"
          aria-labelledby={tituloId}
          tabIndex={-1}
          className="absolute right-0 top-full z-30 mt-2 w-[min(22rem,calc(100vw-2rem))] rounded-2xl border border-slate-200 bg-white shadow-card focus:outline-none"
        >
          <div className="flex items-center justify-between gap-3 border-b border-slate-100 px-4 py-3">
            <h2 id={tituloId} className="text-sm font-semibold text-slate-900">Avisos</h2>
            <button
              type="button"
              onClick={() => void marcarTodosComoLeidos()}
              disabled={noLeidas === 0}
              className="text-xs font-semibold text-brand-600 hover:text-brand-700 disabled:text-slate-400"
            >
              Marcar todo como leído
            </button>
          </div>

          {ultimos.length === 0 ? (
            <p className="px-4 py-8 text-center text-sm text-slate-500">Todavía no tenés avisos.</p>
          ) : (
            <ul className="max-h-[70vh] divide-y divide-slate-100 overflow-y-auto">
              {ultimos.map((aviso) => (
                <li key={aviso._id} className="flex gap-3 px-4 py-3">
                  <span
                    aria-hidden="true"
                    className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${aviso.leida ? 'bg-transparent' : 'bg-brand-600'}`}
                  />
                  <div className="min-w-0 flex-1">
                    {aviso.app === 'manager' ? (
                      <button
                        type="button"
                        onClick={() => abrirAviso(aviso)}
                        className="block w-full rounded text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500"
                      >
                        <ContenidoAviso aviso={aviso} />
                      </button>
                    ) : (
                      <div>
                        <ContenidoAviso aviso={aviso} />
                        <a
                          href={urlAvisoDt(aviso)}
                          onClick={() => void marcarAvisoComoLeido(aviso._id)}
                          className="mt-1 inline-block text-xs font-semibold text-brand-600 hover:text-brand-700"
                        >
                          Abrir en el panel de DT
                        </a>
                      </div>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      ) : null}
    </div>
  );
}

function ContenidoAviso({ aviso }: { aviso: Aviso }) {
  return (
    <>
      {aviso.leida ? null : <span className="sr-only">No leído: </span>}
      <span className="block text-sm font-semibold text-slate-900">{aviso.titulo}</span>
      {aviso.mensaje ? <span className="mt-0.5 line-clamp-2 block text-sm text-slate-600">{aviso.mensaje}</span> : null}
      <time dateTime={aviso.createdAt} className="mt-1 block text-xs text-slate-500">
        {tiempoRelativo(aviso.createdAt)}
      </time>
    </>
  );
}
