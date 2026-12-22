import { useEffect } from 'react';

const SITE = 'Overtime Manager';

/** Título de la pestaña. Manager es una app con sesión: no necesita metadatos para buscadores. */
export function usePageTitle(title?: string) {
  useEffect(() => {
    const anterior = document.title;
    document.title = title ? `${title} | ${SITE}` : SITE;
    return () => {
      document.title = anterior;
    };
  }, [title]);
}
