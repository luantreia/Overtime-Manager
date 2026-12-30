import { useEffect, useId, useRef, useState, type CSSProperties } from 'react';
import { createPortal } from 'react-dom';
import { useNavigate } from 'react-router-dom';
import { BellIcon, XMarkIcon } from '@heroicons/react/24/outline';
import {
  marcarAvisoComoLeido,
  marcarTodosComoLeidos,
  refrescarAvisos,
  useAvisos,
} from '../hooks/useAvisos';
import type { Aviso } from '../services/avisosService';
import { tiempoRelativo } from '../utils/tiempoRelativo';
import { DT_URL, ORGANIZACIONES_URL } from '../../perfil/appsUrls';

// Los avisos de los otros paneles se abren allá: las apps no comparten rutas.
const OTRO_PANEL = {
  dt: { url: DT_URL, texto: 'Abrir en el panel de DT' },
  organizaciones: { url: ORGANIZACIONES_URL, texto: 'Abrir en el panel de la organización' },
};
const otroPanel = (aviso: Aviso) => (aviso.app === 'organizaciones' ? OTRO_PANEL.organizaciones : OTRO_PANEL.dt);
const urlAviso = (aviso: Aviso) => `${otroPanel(aviso).url.replace(/\/$/, '')}${aviso.link || ''}`;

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
  // Posición del desplegable en escritorio, tomada del botón al abrir. Se usa un portal (ver abajo).
  const [posicion, setPosicion] = useState({ top: 0, right: 0 });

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
      // El panel vive en un portal, fuera del contenedor: un clic adentro del panel no cuenta como afuera.
      const destino = evento.target as Node;
      if (!contenedorRef.current?.contains(destino) && !panelRef.current?.contains(destino)) setAbierto(false);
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
        onClick={() => {
          if (!abierto && botonRef.current) {
            const r = botonRef.current.getBoundingClientRect();
            setPosicion({ top: r.bottom + 8, right: window.innerWidth - r.right });
          }
          setAbierto((v) => !v);
        }}
        aria-label={etiqueta}
        aria-haspopup="dialog"
        aria-expanded={abierto}
        className="relative inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-lg text-slate-600 transition-colors [touch-action:manipulation] hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 lg:h-10 lg:w-14"
      >
        <BellIcon className="h-6 w-6" aria-hidden="true" />
        {noLeidas > 0 ? (
          <span
            aria-hidden="true"
            className="absolute right-[calc(50%-1.1rem)] top-0.5 inline-flex min-w-[1.1rem] items-center justify-center rounded-full bg-brand-600 px-1 text-2xs font-bold leading-4 text-white"
          >
            {noLeidas > 99 ? '99+' : noLeidas}
          </span>
        ) : null}
      </button>

      {/*
        En móvil el panel es una hoja inferior (fija al borde, por encima de la barra de navegación,
        con handle y botón de cerrar de 44px). Desde sm vuelve a ser el desplegable de siempre.
      */}
      {abierto ? createPortal(
        <div
          ref={panelRef}
          role="dialog"
          aria-labelledby={tituloId}
          tabIndex={-1}
          style={{ '--campana-top': `${posicion.top}px`, '--campana-right': `${posicion.right}px` } as CSSProperties}
          className="fixed inset-x-0 bottom-0 z-50 flex max-h-[85dvh] flex-col rounded-t-2xl border border-slate-200 bg-white pb-[env(safe-area-inset-bottom)] shadow-card focus:outline-none sm:inset-x-auto sm:bottom-auto sm:top-[var(--campana-top)] sm:right-[var(--campana-right)] sm:max-h-none sm:w-[min(22rem,calc(100vw-2rem))] sm:rounded-2xl sm:pb-0"
        >
          <div aria-hidden="true" className="mx-auto mt-2 h-1 w-9 shrink-0 rounded-full bg-slate-300 sm:hidden" />
          <div className="flex shrink-0 items-center justify-between gap-3 border-b border-slate-100 px-4 py-3">
            <h2 id={tituloId} className="text-sm font-semibold text-slate-900">Avisos</h2>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => void marcarTodosComoLeidos()}
                disabled={noLeidas === 0}
                className="inline-flex min-h-11 items-center px-2 text-xs font-semibold text-brand-600 hover:text-brand-700 disabled:text-slate-400 sm:min-h-0 sm:px-0"
              >
                Marcar todo como leído
              </button>
              <button
                type="button"
                onClick={() => {
                  setAbierto(false);
                  botonRef.current?.focus();
                }}
                aria-label="Cerrar avisos"
                className="inline-flex h-11 w-11 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 sm:hidden"
              >
                <XMarkIcon className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>
          </div>

          {ultimos.length === 0 ? (
            <p className="px-4 py-8 text-center text-sm text-slate-500">Todavía no tenés avisos.</p>
          ) : (
            <ul className="min-h-0 flex-1 divide-y divide-slate-100 overflow-y-auto overscroll-contain sm:max-h-[70vh] sm:flex-none">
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
                          href={urlAviso(aviso)}
                          onClick={() => void marcarAvisoComoLeido(aviso._id)}
                          className="mt-1 inline-flex min-h-11 items-center text-xs font-semibold text-brand-600 hover:text-brand-700 sm:min-h-0"
                        >
                          {otroPanel(aviso).texto}
                        </a>
                      </div>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>,
        document.body,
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
