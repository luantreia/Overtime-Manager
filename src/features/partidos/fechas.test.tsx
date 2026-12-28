import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import PartidoCard from '../../shared/components/PartidoCard/PartidoCard';
import { authFetch } from '../../shared/utils/authFetch';
import { getPartidos } from './services/partidoService';

jest.mock('../../shared/utils/authFetch', () => ({ authFetch: jest.fn() }));

it('un partido sin hora se ve en su día y sin inventarle una', async () => {
  (authFetch as jest.Mock).mockResolvedValue([
    { _id: 'a', estado: 'programado', fecha: '2026-11-22T00:00:00.000Z' },
    { _id: 'b', estado: 'programado', fecha: new Date('2026-11-21T20:30').toISOString() },
  ]);
  const [sinHora, conHora] = await getPartidos({ equipoId: 'e' } as any);
  expect([sinHora.fecha, sinHora.hora]).toEqual(['2026-11-22', undefined]);
  expect([conHora.fecha, conHora.hora]).toEqual(['2026-11-21', '20:30']);
  render(<MemoryRouter><PartidoCard partido={sinHora as any} /></MemoryRouter>);
  expect(screen.getByText(/22.*nov/)).toBeInTheDocument();
  expect(screen.queryByText(/\d\d:\d\d/)).toBeNull();
});
