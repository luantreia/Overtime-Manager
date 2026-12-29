import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import TeamSelector from './TeamSelector';
import { EquipoProvider, useEquipo } from '../../../app/providers/EquipoContext';
import { getEquiposDelJugador } from '../../jugadores/services/jugadorEquipoService';

const mockJugador = { jugadorSeleccionado: { id: 'j1' } };
jest.mock('../../../app/providers/JugadorContext', () => ({ useJugador: () => mockJugador }));
jest.mock('../../jugadores/services/jugadorEquipoService', () => ({ getEquiposDelJugador: jest.fn() }));

const Estado = () => {
  const { modoLod, modoTodos, equipoSeleccionado } = useEquipo();
  return <output>{modoLod ? 'lod' : modoTodos ? 'todos' : equipoSeleccionado?.nombre ?? 'nada'}</output>;
};
const montar = (equipos: string[]) => {
  (getEquiposDelJugador as jest.Mock).mockResolvedValue(equipos.map((nombre) => ({ id: nombre, nombre })));
  return render(<EquipoProvider><TeamSelector compacto /><Estado /></EquipoProvider>);
};
const opciones = async () => {
  fireEvent.click(await screen.findByRole('button', { name: /Equipo o LoD/ }));
  return screen.findAllByRole('option');
};
// jsdom no lo trae y Headless UI lo usa al abrir y cerrar el menú.
beforeAll(() => {
  window.ResizeObserver = class { observe() {} unobserve() {} disconnect() {} } as unknown as typeof ResizeObserver;
});
beforeEach(() => localStorage.clear());

it('LoD está siempre, aunque no tengas equipo', async () => {
  montar([]);
  expect((await opciones()).map((o) => o.textContent)).toEqual(['LoD']);
});

it('se elige LoD, se recuerda al volver y se puede salir', async () => {
  const { unmount } = montar(['MORAN', 'LYNCH']);
  const lista = await opciones();
  expect(lista.map((o) => o.textContent)).toEqual(['Todos mis equipos', 'MORAN', 'LYNCH', 'LoD']);
  fireEvent.click(lista[3]);
  await waitFor(() => expect(screen.getByRole('status')).toHaveTextContent('lod'));
  unmount();
  montar(['MORAN', 'LYNCH']);
  await waitFor(() => expect(screen.getByRole('status')).toHaveTextContent('lod'));
  fireEvent.click((await opciones())[1]);
  await waitFor(() => expect(screen.getByRole('status')).toHaveTextContent('MORAN'));
});
