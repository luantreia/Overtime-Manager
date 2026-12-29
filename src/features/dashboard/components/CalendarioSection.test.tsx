import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { axe, toHaveNoViolations } from 'jest-axe';
import CalendarioSection from './CalendarioSection';
import { ToastProvider } from '../../../shared/components/Toast/ToastProvider';
import { authFetch } from '../../../shared/utils/authFetch';

expect.extend(toHaveNoViolations);
jest.mock('../../../shared/utils/authFetch', () => ({ authFetch: jest.fn(async () => ({ ok: true })) }));

const enUnRato = new Date(Date.now() + 60 * 60 * 1000).toISOString();
const equipo = (id: string, nombre: string) => ({ _id: id, nombre });
const entrenamiento = (id: string, eq: string) =>
  ({ _id: id, fecha: enUnRato, estado: 'programado', equipo: equipo(eq, `Equipo ${eq}`), respuesta: 'sin_respuesta', respuestaMotivo: '', asistencia: 'convocado', semanal: true }) as any;
const partido = { id: 'p1', fechaISO: new Date().toISOString(), estado: 'programado', equipoLocal: equipo('a', 'Lobos'), equipoVisitante: equipo('b', 'Pumas') } as any;

const lobby = { id: 'l1', momento: new Date(), sinHora: false, fechaTexto: 'hoy', titulo: 'Picado del parque', detalle: 'LoD · La Plaza', cerrado: false, cancelado: false, enJuego: false, marcador: null, delta: null, resultado: null, to: '/plaza/lobby/l1' };

const montar = (onRespuesta = jest.fn()) => {
  const view = render(
    <ToastProvider><MemoryRouter>
      <CalendarioSection entrenamientos={[entrenamiento('1', 'a'), entrenamiento('2', 'b')]} partidosPorEquipo={{ a: [partido], b: [partido] }} lod={[]} cargando={false} onRespuesta={onRespuesta} />
    </MemoryRouter></ToastProvider>,
  );
  // Un domingo a última hora, «en un rato» cae en la semana siguiente.
  if (!screen.queryAllByText('¿Vas?').length) fireEvent.click(screen.getByRole('button', { name: 'Semana siguiente' }));
  return { ...view, onRespuesta };
};

describe('Tu semana', () => {
  it('junta los entrenamientos de todos mis equipos', async () => {
    const { container } = montar();
    expect(screen.getAllByText('¿Vas?')).toHaveLength(2);
    expect(await axe(container)).toHaveNoViolations();
  });
  it('muestra una vez el partido entre dos equipos míos, y suma lo de LoD', () => {
    render(
      <ToastProvider><MemoryRouter>
        <CalendarioSection entrenamientos={[]} partidosPorEquipo={{ a: [partido], b: [partido] }} lod={[lobby, { ...lobby, id: 'p1', titulo: 'Repetido' }]} cargando={false} onRespuesta={jest.fn()} />
      </MemoryRouter></ToastProvider>,
    );
    expect(screen.getAllByText('Lobos vs Pumas')).toHaveLength(1);
    expect(screen.getByText('Picado del parque')).toBeInTheDocument();
    expect(screen.queryByText('Repetido')).toBeNull();
  });
  it('se responde desde ahí', async () => {
    const { onRespuesta } = montar();
    fireEvent.click(screen.getAllByText('¿Vas?')[0]);
    fireEvent.click(within(await screen.findByRole('dialog')).getByRole('button', { name: 'Voy' }));
    await waitFor(() => expect(onRespuesta).toHaveBeenCalledWith('1', 'voy'));
    expect(authFetch).toHaveBeenCalledWith('/entrenamientos/1/respuesta', expect.objectContaining({ method: 'PUT' }));
  });
});
