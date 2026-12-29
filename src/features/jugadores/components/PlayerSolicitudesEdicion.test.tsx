import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import PlayerSolicitudesEdicion from './PlayerSolicitudesEdicion';
import { ToastProvider } from '../../../shared/components/Toast/ToastProvider';
import { authFetch } from '../../../shared/utils/authFetch';

let mockUsuario = { id: 'dt', rol: 'usuario' };
jest.mock('../../../app/providers/AuthContext', () => ({ useAuth: () => ({ user: mockUsuario }) }));
jest.mock('../../../shared/utils/authFetch', () => ({ authFetch: jest.fn() }));

const E1 = 'a'.repeat(24);
// Va en la primera página: el pedido de esta ficha está en la segunda.
const ajena = { _id: 'x', tipo: 'jugador-equipo-crear', estado: 'pendiente', creadoPor: 'z', datosPropuestos: { jugadorId: 'j9', equipoId: 'b'.repeat(24) } };
const montar = (id: string, creador: string) => {
  mockUsuario = { id, rol: 'usuario' };
  const pedido = { _id: 's1', tipo: 'jugador-equipo-crear', estado: 'pendiente', creadoPor: { _id: creador, nombre: 'Alguien' }, datosPropuestos: { jugadorId: 'j1', equipoId: E1 } };
  (authFetch as jest.Mock).mockImplementation(async (url: string) => {
    if (url.startsWith('/solicitudes-edicion?')) return { solicitudes: url.includes('page=2') ? [pedido] : [ajena], totalPages: 2 };
    if (url === `/equipos/${E1}`) return { _id: E1, nombre: 'Osos', creadoPor: 'dt', administradores: [{ _id: 'ayudante', nombre: 'Ayudante' }] };
    if (url.startsWith('/usuarios/')) return { id: creador, nombre: 'Alguien' };
    return [];
  });
  render(<ToastProvider><PlayerSolicitudesEdicion jugadorId="j1" administradores={['ana']} /></ToastProvider>);
};

it.each([['dt', 'ana'], ['ayudante', 'ana'], ['ana', 'dt']])('%s puede aprobar lo que pidió %s', async (id, creador) => {
  montar(id, creador);
  fireEvent.click(await screen.findByRole('button', { name: 'Aprobar' }));
  await waitFor(() => expect(authFetch).toHaveBeenCalledWith('/solicitudes-edicion/s1', expect.objectContaining({ method: 'PUT' })));
});

it('quien no es parte no ve acciones', async () => {
  montar('otro', 'ana');
  expect(await screen.findByText('Solicitar unirse a equipo')).toBeInTheDocument();
  expect(screen.queryByRole('button')).toBeNull();
});
