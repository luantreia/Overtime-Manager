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

const montar = (equipoId: string | null, onRespuesta = jest.fn()) => {
  const view = render(
    <ToastProvider><MemoryRouter>
      <CalendarioSection entrenamientos={[entrenamiento('1', 'a'), entrenamiento('2', 'b')]} partidosPorEquipo={{ a: [partido], b: [partido] }} equipoId={equipoId} cargando={false} onRespuesta={onRespuesta} />
    </MemoryRouter></ToastProvider>,
  );
  // Un domingo a última hora, «en un rato» cae en la semana siguiente.
  if (!screen.queryAllByText('¿Vas?').length) fireEvent.click(screen.getByRole('button', { name: 'Semana siguiente' }));
  return { ...view, onRespuesta };
};

describe('Tu semana', () => {
  it('junta los entrenamientos de todos mis equipos', async () => {
    const { container } = montar(null);
    expect(screen.getAllByText('¿Vas?')).toHaveLength(2);
    expect(await axe(container)).toHaveNoViolations();
  });
  it('muestra una vez el partido entre dos equipos míos', () => {
    render(
      <ToastProvider><MemoryRouter>
        <CalendarioSection entrenamientos={[]} partidosPorEquipo={{ a: [partido], b: [partido] }} equipoId={null} cargando={false} onRespuesta={jest.fn()} />
      </MemoryRouter></ToastProvider>,
    );
    expect(screen.getAllByText('Lobos vs Pumas')).toHaveLength(1);
  });
  it('con un equipo elegido muestra sólo lo suyo, y se responde desde ahí', async () => {
    const { onRespuesta } = montar('a');
    fireEvent.click(screen.getByText('¿Vas?'));
    fireEvent.click(within(await screen.findByRole('dialog')).getByRole('button', { name: 'Voy' }));
    await waitFor(() => expect(onRespuesta).toHaveBeenCalledWith('1', 'voy'));
    expect(authFetch).toHaveBeenCalledWith('/entrenamientos/1/respuesta', expect.objectContaining({ method: 'PUT' }));
  });
});
