import { Listbox, Transition } from '@headlessui/react';
import { Fragment } from 'react';
import { useEquipo, TODOS_LOS_EQUIPOS } from '../../../app/providers/EquipoContext';
import { ChevronUpDownIcon, CheckIcon } from '@heroicons/react/24/outline';
import type { Equipo } from '../../../types';

const optionClassName = (active: boolean) =>
  `relative cursor-pointer select-none py-2 pl-10 pr-4 text-sm ${
    active ? 'bg-brand-50 text-brand-700' : 'text-slate-700'
  }`;

/**
 * Selector de equipo del jugador seleccionado.
 * - Varios equipos: selector.
 * - Uno: su nombre, sin selector.
 * - Ninguno: estado vacío con el siguiente paso.
 */
const TeamSelector = ({ compacto = false }: { compacto?: boolean } = {}) => {
  const { equipos, equipoSeleccionado, modoTodos, seleccionarEquipo, seleccionarTodos, loading, error } = useEquipo();

  const handleCambiar = (valor: string) => {
    if (valor === TODOS_LOS_EQUIPOS) {
      seleccionarTodos();
      return;
    }
    seleccionarEquipo(valor);
  };
  const valorActual = modoTodos ? TODOS_LOS_EQUIPOS : equipoSeleccionado?.id ?? '';
  const nombreActual = modoTodos ? 'Todos mis equipos' : equipoSeleccionado?.nombre ?? 'Seleccionar equipo';

  if (loading) {
    return <div className={`${compacto ? 'h-11 w-full' : 'h-10 w-48'} animate-pulse rounded-lg bg-slate-200`} aria-label="Cargando equipos" />;
  }

  if (error) {
    return (
      <p role="alert" className="text-sm text-rose-700">
        No pudimos cargar los equipos del jugador.
      </p>
    );
  }

  // En la barra compacta no entra la tarjeta del estado vacío: alcanza con una línea.
  if (equipos.length === 0 && compacto) {
    return <p className="truncate text-sm text-slate-500">Sin equipo</p>;
  }

  if (equipos.length === 0) {
    return (
      <div className="rounded-lg border border-dashed border-slate-300 bg-white/60 px-4 py-3 text-sm text-slate-600">
        <p className="font-medium text-slate-700">Este jugador todavía no está en ningún equipo.</p>
        <p className="mt-1 text-slate-500">Pedile a tu DT que te agregue al plantel.</p>
      </div>
    );
  }

  if (equipos.length === 1) {
    return (
      <p className="min-w-0 truncate text-sm text-slate-700">
        <span className="text-slate-500">Equipo: </span>
        <span className="font-semibold">{equipos[0].nombre}</span>
      </p>
    );
  }

  return (
    <div className={compacto ? 'flex min-w-0 flex-1 items-center' : 'flex items-center gap-3'}>
      <span className={compacto ? 'sr-only' : 'text-sm text-slate-500'} id="equipo-activo-label">
        Equipo
      </span>
      <Listbox value={valorActual} onChange={handleCambiar}>
        <div className={compacto ? 'relative min-w-0 flex-1' : 'relative w-56'}>
          <Listbox.Button
            aria-labelledby="equipo-activo-label"
            className="relative w-full cursor-pointer rounded-lg border border-slate-200 bg-white min-h-11 py-2 pl-3 pr-10 text-left text-sm font-medium text-slate-700 shadow-sm focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/20"
          >
            <span className="block truncate">{nombreActual}</span>
            <span className="pointer-events-none absolute inset-y-0 right-0 flex items-center pr-2 text-muted">
              <ChevronUpDownIcon aria-hidden="true" className="h-5 w-5" />
            </span>
          </Listbox.Button>
          <Transition as={Fragment} leave="transition ease-in duration-100" leaveFrom="opacity-100" leaveTo="opacity-0">
            <Listbox.Options className="absolute z-10 mt-1 max-h-60 w-full overflow-auto rounded-lg bg-white py-1 text-base shadow-lg ring-1 ring-black/5 focus:outline-none sm:text-sm">
              <Listbox.Option
                value={TODOS_LOS_EQUIPOS}
                className={({ active }: { active: boolean }) => optionClassName(active)}
              >
                {({ selected }: { selected: boolean }) => (
                  <>
                    <span className={`block truncate ${selected ? 'font-semibold' : 'font-normal'}`}>Todos mis equipos</span>
                    {selected ? (
                      <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-brand-600">
                        <CheckIcon aria-hidden="true" className="h-5 w-5" />
                      </span>
                    ) : null}
                  </>
                )}
              </Listbox.Option>
              {equipos.map((equipo: Equipo) => (
                <Listbox.Option
                  key={equipo.id}
                  value={equipo.id}
                  className={({ active }: { active: boolean }) => optionClassName(active)}
                >
                  {({ selected }: { selected: boolean }) => (
                    <>
                      <span className={`block truncate ${selected ? 'font-semibold' : 'font-normal'}`}>{equipo.nombre}</span>
                      {selected ? (
                        <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-brand-600">
                          <CheckIcon aria-hidden="true" className="h-5 w-5" />
                        </span>
                      ) : null}
                    </>
                  )}
                </Listbox.Option>
              ))}
            </Listbox.Options>
          </Transition>
        </div>
      </Listbox>
    </div>
  );
};

export default TeamSelector;
