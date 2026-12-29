import { useRef, useState, type ReactNode } from 'react';
import { useSearchParams } from 'react-router-dom';
import { AdjustmentsHorizontalIcon } from '@heroicons/react/24/outline';
import { Button, Overlay, TabPanel, Tabs } from 'overtime-kit';

const PESTANAS = [{ id: 'evolucion', label: 'Evolución' }, { id: 'partidos', label: 'Partidos' }] as const;

interface Props {
  jugador: string;
  filtros: ReactNode;
  /** Cuántos filtros están puestos. */
  activos: number;
  onLimpiar: () => void;
  /** Métricas y gráfico: se reparten el alto de la pantalla. */
  evolucion: ReactNode;
  /** Lista: scrollea dentro de su pestaña. */
  partidos: ReactNode;
}

/**
 * Estadísticas en una sola pantalla, igual para equipo y LoD. El contenido va en `absolute` para no
 * empujar: el marco toma lo que <main> deja libre, midan lo que midan las barras y el pie. Si la
 * pantalla es muy baja manda el alto mínimo y la página vuelve a scrollear.
 */
const MarcoEstadisticas = ({ jugador, filtros, activos, onLimpiar, evolucion, partidos }: Props) => {
  const [params, setParams] = useSearchParams();
  const [abierto, setAbierto] = useState(false);
  const botonFiltros = useRef<HTMLButtonElement>(null);
  const cerrar = () => {
    setAbierto(false);
    botonFiltros.current?.focus();
  };
  const tab = params.get('tab') === 'partidos' ? 'partidos' : 'evolucion';
  const cambiar = (id: string) => setParams((p) => {
    const nuevos = new URLSearchParams(p);
    if (id === 'partidos') nuevos.set('tab', id);
    else nuevos.delete('tab');
    return nuevos;
  }, { replace: true });

  return (
    <div className="relative min-h-[26rem] flex-1">
      <div className="absolute inset-0 flex flex-col gap-2 sm:gap-4">
        <div className="flex shrink-0 items-center gap-2">
          {/* En el celular la barra inferior ya dice dónde estás: ese alto es para el gráfico. */}
          <h1 className="sr-only min-w-0 truncate text-2xl font-semibold text-slate-900 sm:not-sr-only sm:flex-1 sm:truncate">
            Estadísticas de {jugador}
          </h1>
          <Tabs
            aria-label="Vista de estadísticas"
            idBase="estadisticas"
            variante="segmentado"
            items={PESTANAS}
            value={tab}
            onChange={cambiar}
            className="min-w-0 flex-1 !p-0.5 sm:flex-none [&>button]:min-h-[44px] [&>button]:flex-1"
          />
          <button
            ref={botonFiltros}
            type="button"
            aria-haspopup="dialog"
            onClick={() => setAbierto(true)}
            className={`inline-flex min-h-[48px] shrink-0 items-center gap-2 rounded-lg border px-3 text-sm font-semibold ${
              activos ? 'border-brand-600 bg-brand-50 text-brand-700' : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
            }`}
          >
            <AdjustmentsHorizontalIcon className="h-5 w-5" aria-hidden="true" />
            Filtros{activos ? <span className="tabular-nums">({activos})</span> : null}
          </button>
        </div>
        <TabPanel
          key={tab}
          idBase="estadisticas"
          id={tab}
          className={`min-h-0 flex-1 focus:outline-none ${tab === 'partidos' ? '-mx-1 space-y-4 overflow-y-auto px-1 pb-2' : 'flex flex-col gap-2 sm:gap-4'}`}
        >
          {tab === 'partidos' ? partidos : evolucion}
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
