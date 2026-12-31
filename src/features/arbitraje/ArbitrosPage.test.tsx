import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import ArbitrosPage from './ArbitrosPage';
import { ToastProvider } from '../../shared/components/Toast/ToastProvider';
import { authFetch } from '../../shared/utils/authFetch';

jest.mock('../../shared/utils/authFetch', () => ({ authFetch: jest.fn() }));

const partido = { _id: 'p1', fecha: '2027-03-06T18:00:00Z', fechaConfirmada: true, estado: 'programado', local: 'C', visitante: 'D', competencia: 'Liga', sede: null, cancha: null };
const datos = (yo: string | null = null) => ({
  proximos: yo ? [{ partido, puestos: [{ rol: yo, puesto: 'Juez de línea', equipo: 'Equipo A' }] }] : [],
  delEquipo: [{ _id: 'd1', equipo: { _id: 'a', nombre: 'Equipo A' }, partido, yo, puestos: [
    { rol: 'arbitro_linea', puesto: 'Juez de línea', cantidad: 2, personas: [{ usuarioId: 'x', nombre: 'Beto' }] },
    { rol: 'cronometrista', puesto: 'Cronometrista', cantidad: 1, personas: [{ usuarioId: 'z', nombre: 'Caro' }] },
  ] }],
  arbitraje: { dirigidos: 0, puestos: [], partidos: [] },
  organizaciones: [
    { _id: 'o1', nombre: 'Asociación', logo: null, estado: null, cercana: true },
    { _id: 'o2', nombre: 'Lejana', logo: null, estado: null, cercana: false },
  ],
});
let llamadas: unknown[][];
let respuesta: ReturnType<typeof datos>;
beforeEach(() => {
  llamadas = [];
  respuesta = datos();
  (authFetch as jest.Mock).mockImplementation(async (url: string, op?: any) => {
    if (op) { llamadas.push([op.method, url, op.body]); respuesta = datos('arbitro_linea'); return { ok: true }; }
    return respuesta;
  });
});
const abrir = () => render(<ToastProvider><ArbitrosPage /></ToastProvider>);

it('se anota en el lugar libre de su equipo y se puede bajar', async () => {
  abrir();
  fireEvent.click(await screen.findByRole('button', { name: 'Voy de Juez de línea a C vs D' }));
  expect(await screen.findByRole('button', { name: 'Bajarme de C vs D' })).toBeInTheDocument();
  expect(llamadas).toEqual([['POST', '/arbitros/designaciones/d1/yo', { rol: 'arbitro_linea' }]]);
  expect(screen.getByText('Juez de línea (por Equipo A)')).toBeInTheDocument();
  expect(screen.queryByRole('button', { name: /Voy de/ })).toBeNull();
});

it('se ofrece en una organización; las que no son de sus equipos aparecen al buscarlas', async () => {
  abrir();
  expect(await screen.findByText('Asociación')).toBeInTheDocument();
  expect(screen.queryByText('Lejana')).toBeNull();
  fireEvent.change(screen.getByLabelText('Buscar organización'), { target: { value: 'lej' } });
  fireEvent.click(screen.getByRole('button', { name: 'Ofrecerme en Lejana' }));
  await waitFor(() => expect(llamadas).toEqual([['POST', '/arbitros/postulaciones', { organizacion: 'o2' }]]));
});
