import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import MisConvocatorias from './MisConvocatorias';
import { ToastProvider } from '../../shared/components/Toast/ToastProvider';
import * as servicio from './convocatoriasService';

jest.mock('./convocatoriasService');
const mock = servicio as jest.Mocked<typeof servicio>;
const base: servicio.MiConvocatoria = {
  _id: 'c1', partidoId: 'p1', jugadorId: 'j1', jugador: 'Ana', fecha: new Date(Date.now() + 9e8).toISOString(), lugar: 'Club',
  estadoPartido: 'programado', equipo: { _id: 'e1', nombre: 'Lobos' }, rival: 'Osos', indicaciones: 'Llegar 18:30', compartirRival: false,
  abierta: true, respuesta: 'sin_respuesta', motivo: '', porStaff: false, respuestaPrevia: null,
  convocados: [{ jugadorId: 'j1', jugador: 'Ana', respuesta: 'sin_respuesta' }],
};
const montar = (soloPendientes = false) => render(<ToastProvider><MisConvocatorias soloPendientes={soloPendientes} /></ToastProvider>);

beforeEach(() => {
  jest.resetAllMocks();
  mock.responderConvocatoria.mockResolvedValue({ ok: true });
});

it('responde por la ficha correcta y deja la elección marcada', async () => {
  mock.getMisConvocatorias.mockResolvedValue([base]);
  montar(true);
  expect(await screen.findByText('Llegar 18:30')).toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: 'Voy' }));
  await waitFor(() => expect(screen.getByRole('button', { name: 'Voy' })).toHaveAttribute('aria-pressed', 'true'));
  expect(mock.responderConvocatoria).toHaveBeenCalledWith('c1', 'j1', 'voy', '');
});

it('si cambió la fecha explica por qué pregunta de nuevo; cerrada no deja responder', async () => {
  mock.getMisConvocatorias.mockResolvedValue([
    { ...base, respuestaPrevia: 'voy' },
    { ...base, _id: 'c2', abierta: false, estadoPartido: 'cancelado', respuesta: 'voy' },
  ]);
  montar();
  expect(await screen.findByText(/Cambió la fecha/)).toBeInTheDocument();
  expect(screen.getByText('Partido cancelado')).toBeInTheDocument();
  expect(screen.getAllByRole('button', { name: 'Voy' })).toHaveLength(1);
});
