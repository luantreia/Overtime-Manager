import { Listbox, Transition } from '@headlessui/react';
import { Fragment } from 'react';
import { useEquipo, MODO_LOD, TODOS_LOS_EQUIPOS } from '../../../app/providers/EquipoContext';
import { ChevronUpDownIcon, CheckIcon } from '@heroicons/react/24/outline';

const Opcion = ({ valor, texto, separada = false }: { valor: string; texto: string; separada?: boolean }) => (
  <Listbox.Option
    value={valor}
    className={({ active }: { active: boolean }) =>
      `relative cursor-pointer select-none py-2 pl-10 pr-4 text-sm ${separada ? 'mt-1 border-t border-slate-200' : ''} ${
        active ? 'bg-brand-50 text-brand-700' : 'text-slate-700'
      }`
    }
  >
    {({ selected }: { selected: boolean }) => (
      <>
        <span className={`block truncate ${selected ? 'font-semibold' : 'font-normal'}`}>{texto}</span>
        {selected ? (
          <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-brand-600">
            <CheckIcon aria-hidden="true" className="h-5 w-5" />
          </span>
        ) : null}
      </>
    )}
  </Listbox.Option>
);

/**
 * Qué se está mirando: un equipo del jugador, todos (con 2 o más) o LoD. LoD va separado porque no
 * es un equipo, y está siempre: también se juega sin tener ninguno.
 */
const TeamSelector = ({ compacto = false }: { compacto?: boolean } = {}) => {
  const { equipos, equipoSeleccionado, modoTodos, modoLod, seleccionarEquipo, seleccionarTodos, seleccionarLod, loading, error } = useEquipo();

  const handleCambiar = (valor: string) => {
    if (valor === MODO_LOD) seleccionarLod();
    else if (valor === TODOS_LOS_EQUIPOS) seleccionarTodos();
    else seleccionarEquipo(valor);
  };
  let valorActual = equipoSeleccionado?.id ?? '';
  let nombreActual = equipoSeleccionado?.nombre ?? 'Sin equipo';
  if (modoTodos) [valorActual, nombreActual] = [TODOS_LOS_EQUIPOS, 'Todos mis equipos'];
  if (modoLod) [valorActual, nombreActual] = [MODO_LOD, 'LoD'];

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

  return (
    <div className={compacto ? 'flex min-w-0 flex-1 items-center' : 'flex items-center gap-3'}>
      {compacto ? null : <span aria-hidden="true" className="text-sm text-slate-500">Equipo o LoD</span>}
      <Listbox value={valorActual} onChange={handleCambiar}>
        <div className={compacto ? 'relative min-w-0 flex-1' : 'relative w-56'}>
          <Listbox.Button
            className="relative w-full cursor-pointer rounded-lg border border-slate-200 bg-white min-h-11 py-2 pl-3 pr-10 text-left text-sm font-medium text-slate-700 shadow-sm focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/20"
          >
            {/* Headless UI pisa aria-labelledby: la etiqueta tiene que ir adentro del botón. */}
            <span className="block truncate"><span className="sr-only">Equipo o LoD: </span>{nombreActual}</span>
            <span className="pointer-events-none absolute inset-y-0 right-0 flex items-center pr-2 text-muted">
              <ChevronUpDownIcon aria-hidden="true" className="h-5 w-5" />
            </span>
          </Listbox.Button>
          <Transition as={Fragment} leave="transition ease-in duration-100" leaveFrom="opacity-100" leaveTo="opacity-0">
            <Listbox.Options className="absolute right-0 z-10 mt-1 max-h-60 w-max min-w-full max-w-[16rem] overflow-auto rounded-lg bg-white py-1 text-base shadow-lg ring-1 ring-black/5 focus:outline-none sm:text-sm">
              {equipos.length > 1 ? <Opcion valor={TODOS_LOS_EQUIPOS} texto="Todos mis equipos" /> : null}
              {equipos.map((equipo) => <Opcion key={equipo.id} valor={equipo.id} texto={equipo.nombre} />)}
              <Opcion valor={MODO_LOD} texto="LoD" separada={equipos.length > 0} />
            </Listbox.Options>
          </Transition>
        </div>
      </Listbox>
    </div>
  );
};

export default TeamSelector;
