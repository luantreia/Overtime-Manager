import { useEquipo, MODO_LOD, TODOS_LOS_EQUIPOS } from '../../../app/providers/EquipoContext';
import SelectorBarra, { SelectorBarraCargando } from '../../../shared/components/SelectorBarra';

/**
 * Qué se está mirando: un equipo del jugador, todos (con 2 o más) o LoD. LoD va separado porque no
 * es un equipo, y está siempre: también se juega sin tener ninguno.
 */
const TeamSelector = () => {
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

  if (loading) return <SelectorBarraCargando etiqueta="Cargando equipos" />;

  if (error) {
    return (
      <p role="alert" className="text-sm text-rose-700">
        No pudimos cargar los equipos del jugador.
      </p>
    );
  }

  return (
    <SelectorBarra
      etiqueta="Equipo o LoD"
      valor={valorActual}
      texto={nombreActual}
      opciones={[
        ...(equipos.length > 1 ? [{ valor: TODOS_LOS_EQUIPOS, texto: 'Todos mis equipos' }] : []),
        ...equipos.map((e) => ({ valor: e.id, texto: e.nombre })),
        { valor: MODO_LOD, texto: 'LoD', separada: equipos.length > 0 },
      ]}
      onCambiar={handleCambiar}
    />
  );
};

export default TeamSelector;
