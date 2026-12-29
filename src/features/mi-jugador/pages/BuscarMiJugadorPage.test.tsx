import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import BuscarMiJugadorPage from './BuscarMiJugadorPage';
import { ToastProvider } from '../../../shared/components/Toast/ToastProvider';
import { authFetch } from '../../../shared/utils/authFetch';

const mockRecargar = jest.fn();
jest.mock('../../../app/providers/JugadorContext', () => ({
  JUGADOR_STORAGE_KEY: 'k', useJugador: () => ({ recargarJugadores: mockRecargar }),
}));
jest.mock('../../../shared/utils/authFetch', () => ({ authFetch: jest.fn() }));
jest.mock('../../jugadores/services/jugadorEquipoService', () => ({ getEquiposDelJugador: () => Promise.resolve([]) }));

const ana = { _id: 'j1', nombre: 'Ana', perfilReclamado: false };
let respuestas: Record<string, unknown>;
const montar = async () => {
  render(
    <ToastProvider>
      <MemoryRouter initialEntries={['/mi-jugador/buscar']}>
        <Routes>
          <Route path="/mi-jugador/buscar" element={<BuscarMiJugadorPage />} />
          <Route path="/dashboard" element={<p>panel</p>} />
        </Routes>
      </MemoryRouter>
    </ToastProvider>,
  );
  fireEvent.change(screen.getByLabelText('Nombre o alias'), { target: { value: 'Ana' } });
  fireEvent.click(screen.getByRole('button', { name: 'Buscar' }));
  fireEvent.click(await screen.findByRole('button', { name: /Soy yo/ }));
};

beforeEach(() => {
  localStorage.clear();
  mockRecargar.mockReset().mockResolvedValue(undefined);
  respuestas = { '/jugadores/me/reclamo': { ficha: null, pendiente: null } };
  (authFetch as jest.Mock).mockImplementation((ruta: string) =>
    Promise.resolve(ruta.startsWith('/jugadores?') ? { items: [ana] } : respuestas[ruta]));
});

it('una ficha libre queda suya y entra directo a su panel', async () => {
  respuestas['/jugadores/j1/claim'] = { vinculado: true };
  await montar();
  expect(await screen.findByText('panel')).toBeInTheDocument();
  expect(localStorage.getItem('k')).toBe('j1');
  expect(mockRecargar).toHaveBeenCalledTimes(1);
});

it('sin email confirmado dice qué falta y, al volver con el email confirmado, entra solo', async () => {
  respuestas['/jugadores/j1/claim'] = { vinculado: false, faltaConfirmarEmail: true };
  await montar();
  expect(await screen.findByText(/confirmá tu email/)).toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Reenviar el mail' })).toBeInTheDocument();
  respuestas['/jugadores/me/reclamo'] = { ficha: { _id: 'j1', nombre: 'Ana' }, pendiente: null };
  fireEvent.focus(window);
  expect(await screen.findByText('panel')).toBeInTheDocument();
});
