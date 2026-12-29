import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';

/**
 * Zoom horizontal de una caja con `columnas` columnas. Sin zoom, todas entran a lo ancho. Se acerca
 * con dos dedos, con Ctrl + rueda (o el gesto del trackpad) o llamando a `irA`; lo que está bajo los
 * dedos queda en su lugar. `clave` identifica los datos: si cambian, se vuelve a ver todo.
 */
export const useZoomHorizontal = (columnas: number, anchoMax: number, clave: string) => {
  const [caja, setCaja] = useState<HTMLDivElement | null>(null);
  const [medida, setMedida] = useState({ ancho: 0, alto: 0 });
  const [zoom, setZoom] = useState<{ clave: string; ancho: number } | null>(null);
  /** Qué parte del contenido (0 a 1) tiene que quedar a cuántos px del borde de la caja. */
  const ancla = useRef<{ parte: number; px: number } | null>(null);

  const base = columnas ? medida.ancho / columnas : 0;
  const pedido = zoom?.clave === clave ? zoom.ancho : null;
  // Al agrandarse la pantalla, un zoom viejo puede quedar por debajo de «entra todo».
  const ancho = pedido === null ? base : Math.max(pedido, base);
  const ampliado = pedido !== null;

  useEffect(() => {
    if (!caja) return;
    const medir = () => setMedida({ ancho: caja.clientWidth, alto: caja.clientHeight });
    medir();
    if (typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(medir);
    ro.observe(caja);
    return () => ro.disconnect();
  }, [caja]);

  const fijar = useCallback((nuevo: number | null) => setZoom(nuevo === null ? null : { clave, ancho: nuevo }), [clave]);

  /**
   * Salta a un ancho dejando centrada una columna entera: la que está en `px` (medido desde
   * el principio del contenido) o, si no se dice, la del
   * centro (o la más nueva, si se está viendo el final). `null` vuelve a mostrar todo.
   */
  const irA = (nuevo: number | null, px?: number) => {
    if (caja && ancho) {
      const alFinal = caja.scrollLeft + caja.clientWidth >= caja.scrollWidth - 2;
      const donde = px ?? caja.scrollLeft + caja.clientWidth / (alFinal ? 1 : 2);
      const columna = Math.min(columnas - 1, Math.floor(donde / ancho));
      ancla.current = { parte: (columna + 0.5) / columnas, px: caja.clientWidth / 2 };
    }
    fijar(nuevo);
  };

  useLayoutEffect(() => {
    if (!caja || !ancla.current) return;
    caja.scrollLeft = ancla.current.parte * caja.scrollWidth - ancla.current.px;
    ancla.current = null;
  }, [caja, ancho]);

  useEffect(() => {
    if (!caja || !base) return;
    const escalar = (nuevo: number, x: number) => {
      const max = Math.max(anchoMax, base);
      const px = x - caja.getBoundingClientRect().left;
      ancla.current = { parte: (caja.scrollLeft + px) / caja.scrollWidth, px };
      fijar(nuevo <= base ? null : Math.min(nuevo, max));
    };
    let inicio: { dedos: number; ancho: number } | null = null;
    const separacion = (t: TouchList) => Math.max(20, Math.hypot(t[0].clientX - t[1].clientX, t[0].clientY - t[1].clientY));
    const alMover = (e: TouchEvent) => {
      if (e.touches.length !== 2) return;
      e.preventDefault();
      inicio ??= { dedos: separacion(e.touches), ancho };
      escalar((inicio.ancho * separacion(e.touches)) / inicio.dedos, (e.touches[0].clientX + e.touches[1].clientX) / 2);
    };
    const alGirar = (e: WheelEvent) => {
      if (!e.ctrlKey) return;
      e.preventDefault();
      // Una rueda manda saltos de ±100 y un trackpad, de a poquito.
      escalar(ancho * Math.exp(-Math.max(-40, Math.min(40, e.deltaY)) / 100), e.clientX);
    };
    // No pasivos: hay que frenar el zoom del navegador.
    caja.addEventListener('touchmove', alMover, { passive: false });
    caja.addEventListener('wheel', alGirar, { passive: false });
    return () => {
      caja.removeEventListener('touchmove', alMover);
      caja.removeEventListener('wheel', alGirar);
    };
  }, [caja, base, ancho, anchoMax, fijar]);

  return { refCaja: setCaja, base, ancho, alto: medida.alto, ampliado, irA };
};
