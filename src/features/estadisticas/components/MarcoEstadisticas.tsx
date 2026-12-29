import { useRef, useState, type ReactNode } from 'react';
import { useSearchParams } from 'react-router-dom';
import { AdjustmentsHorizontalIcon } from '@heroicons/react/24/outline';
import { Button, Overlay, TabPanel, Tabs } from 'overtime-kit';

export interface Pestana {
  id: string;
  label: string;
  contenido: ReactNode;
  /** El contenido scrollea dentro de la pestaña. Si no, se reparte el alto de la pantalla. */
  scroll?: boolean;
}

interface Props {
  titulo: string;
  /** En el celular: sólo hace falta si la barra inferior no dice dónde estás. */
  tituloSiempre?: boolean;
  /** La primera es la que se abre. */
  pestanas: Pestana[];
  filtros: ReactNode;
  /** Cuántos filtros están puestos. */
  activos: number;
  onLimpiar: () => void;
}

/**
 * Estadísticas en una sola pantalla, con pestañas y filtros en un panel. La usan Estadísticas y el ranking LoD. El contenido va en `absolute` para no
 * empujar: el marco toma lo que <main> deja libre, midan lo que midan las barras y el pie. Si la
 * pantalla es muy baja manda el alto mínimo y la página vuelve a scrollear.
 */
const MarcoEstadisticas = ({ titulo, tituloSiempre = false, pestanas, filtros, activos, onLimpiar }: Props) => {
  const [params, setParams] = useSearchParams();
  const [abierto, setAbierto] = useState(false);
  const botonFiltros = useRef<HTMLButtonElement>(null);
  const cerrar = () => {
    setAbierto(false);
    botonFiltros.current?.focus();
  };
  const actual = pestanas.find((p) => p.id === params.get('tab')) ?? pestanas[0];
  const cambiar = (id: string) => setParams((p) => {
    const nuevos = new URLSearchParams(p);
    if (id !== pestanas[0].id) nuevos.set('tab', id);
    else nuevos.delete('tab');
    return nuevos;
  }, { replace: true });

  return (
    <div className="relative min-h-[26rem] flex-1">
      <div className="absolute inset-0 flex flex-col gap-2 sm:gap-4">
        <div className="flex shrink-0 flex-wrap items-center gap-2 sm:flex-nowrap">
          <h1 className={`min-w-0 truncate font-semibold text-slate-900 sm:flex-1 sm:text-2xl ${tituloSiempre ? 'basis-full text-lg sm:basis-0' : 'sr-only sm:not-sr-only sm:truncate'}`}>
            {titulo}
          </h1>
          <Tabs
            aria-label="Vista de estadísticas"
            idBase="estadisticas"
            variante="segmentado"
            items={pestanas.map(({ id, label }) => ({ id, label }))}
            value={actual.id}
            onChange={cambiar}
            className="min-w-0 flex-1 !p-0.5 sm:flex-none [&>button]:min-h-[44px] [&>button]:flex-1 [&>button]:px-1.5 sm:[&>button]:px-4"
          />
          <button
            ref={botonFiltros}
            type="button"
            aria-haspopup="dialog"
            onClick={() => setAbierto(true)}
            className={`relative inline-flex min-h-[48px] shrink-0 items-center gap-2 rounded-lg border px-3 text-sm font-semibold ${
              activos ? 'border-brand-600 bg-brand-50 text-brand-700' : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
            }`}
          >
            <AdjustmentsHorizontalIcon className="h-5 w-5" aria-hidden="true" />
            <span className={pestanas.length > 2 ? 'sr-only sm:not-sr-only' : ''}>Filtros</span>{activos ? <span className={`tabular-nums ${pestanas.length > 2 ? 'absolute -right-1.5 -top-1.5 rounded-full bg-brand-600 px-1.5 text-2xs text-white sm:static sm:bg-transparent sm:p-0 sm:text-sm sm:text-brand-700' : ''}`}>{activos}</span> : null}
          </button>
        </div>
        <TabPanel
          key={actual.id}
          idBase="estadisticas"
          id={actual.id}
          className={`min-h-0 flex-1 focus:outline-none ${actual.scroll ? '-mx-1 space-y-4 overflow-y-auto px-1 pb-2' : 'flex flex-col gap-2 sm:gap-4'}`}
        >
          {actual.contenido}
        </TabPanel>
      </div>

      <Overlay
        isOpen={abierto}
        onClose={cerrar}
        presentacion="sheet"
        title="Filtros"
        footer={
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={onLimpiar} disabled={!activos}>Limpiar</Button>
            <Button onClick={cerrar}>Listo</Button>
          </div>
        }
      >
        <div className="space-y-4">{filtros}</div>
      </Overlay>
    </div>
  );
};

export default MarcoEstadisticas;
