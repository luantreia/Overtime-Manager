import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import BarraNavegacion from './BarraNavegacion';

const onSalir = jest.fn();
const montar = (autenticado = true, cuenta: string | undefined = 'Ana') =>
  render(
    <MemoryRouter initialEntries={['/inicio']}>
      <BarraNavegacion
        marca="X" nombre="App" bajada="Panel" inicio="/inicio"
        principales={[{ to: '/inicio', label: 'Inicio' }]}
        secundarias={[{ links: [{ to: '/avisos', label: 'Avisos', pendientes: 3 }] }]}
        autenticado={autenticado} cuenta={cuenta} onSalir={onSalir}
      />
    </MemoryRouter>,
  );
// Hay dos «Más»: el de escritorio y el de la barra del celular (CSS muestra uno).
const mas = () => screen.getAllByRole('button', { name: /Más/ });

it('«Más» abre el resto de las secciones y se cierra al elegir una', () => {
  montar();
  expect(screen.queryByRole('link', { name: /Avisos/ })).toBeNull();
  fireEvent.click(mas()[1]);
  fireEvent.click(screen.getByRole('link', { name: /Avisos/ }));
  expect(screen.queryByRole('dialog')).toBeNull();
});

it('Escape cierra la hoja del celular y devuelve el foco a «Más»', () => {
  montar();
  fireEvent.click(mas()[1]);
  expect(screen.getByRole('button', { name: 'Cerrar' })).toHaveFocus();
  fireEvent.keyDown(document, { key: 'Escape' });
  expect(screen.queryByRole('dialog')).toBeNull();
  expect(mas()[1]).toHaveFocus();
});

it('avisa los pendientes sin abrir «Más», dice con qué cuenta se entró y permite salir', () => {
  montar();
  expect(screen.getAllByText('3 pendientes').length).toBeGreaterThan(0);
  fireEvent.click(mas()[0]);
  expect(screen.getByText('Entraste como Ana')).toBeTruthy();
  fireEvent.click(screen.getByRole('button', { name: 'Cerrar sesión' }));
  expect(onSalir).toHaveBeenCalledTimes(1);
});

it('sin sesión sólo ofrece iniciarla', () => {
  montar(false, '');
  expect(screen.queryAllByRole('button')).toHaveLength(0);
  expect(screen.getByRole('link', { name: 'Iniciar sesión' }).getAttribute('href')).toBe('/login');
});

it('con una cuenta sin acceso no ofrece iniciar sesión', () => {
  montar(false, 'Ana');
  expect(screen.queryByRole('link', { name: 'Iniciar sesión' })).toBeNull();
});
