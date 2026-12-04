// =====================================================
// tests/PanelNotas.test.jsx
// Panel desplegable de notas y pendientes (Administrador e Instructor).
// =====================================================
import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render } from '@testing-library/react';
import PanelNotas from '../src/components/PanelNotas.jsx';
import AppLayout from '../src/components/AppLayout.jsx';
import { renderConSesion } from './render-con-sesion.jsx';

vi.mock('../src/services/api.js', () => ({
  notificacionesService: { getByUsuario: vi.fn().mockResolvedValue({ data: { data: [] } }) },
}));

beforeEach(() => localStorage.clear());

const ABRIR = { name: /Abrir notas y pendientes/ };

async function abrir(user) {
  await user.click(screen.getByRole('button', ABRIR));
  return screen.getByRole('complementary', { name: 'Notas y pendientes' });
}

describe('PanelNotas', () => {
  it('should stay hidden until the handle is used, then open and close with it and with Escape', async () => {
    const user = userEvent.setup();
    render(<PanelNotas idUsuario={1} />);
    expect(screen.queryByRole('complementary', { name: 'Notas y pendientes' })).not.toBeInTheDocument();
    expect(screen.getByRole('button', ABRIR)).toHaveAttribute('aria-expanded', 'false');

    await abrir(user);
    expect(screen.getByRole('button', { name: 'Cerrar notas y pendientes' })).toHaveAttribute('aria-expanded', 'true');
    expect(screen.getByLabelText('Nuevo pendiente')).toHaveFocus();

    await user.keyboard('{Escape}');
    expect(screen.queryByRole('complementary', { name: 'Notas y pendientes' })).not.toBeInTheDocument();
    expect(screen.getByRole('button', ABRIR)).toHaveFocus();
  });

  it('should add, complete and delete a pending, showing the progress', async () => {
    const user = userEvent.setup();
    render(<PanelNotas idUsuario={1} />);
    const panel = await abrir(user);

    await user.type(within(panel).getByLabelText('Nuevo pendiente'), 'Revisar entregas{Enter}');
    await user.type(within(panel).getByLabelText('Nuevo pendiente'), 'Llamar a la ficha{Enter}');
    expect(within(panel).getByText('0 de 2 completados')).toBeInTheDocument();

    await user.click(within(panel).getByRole('checkbox', { name: 'Revisar entregas' }));
    expect(within(panel).getByText('1 de 2 completados')).toBeInTheDocument();
    expect(within(panel).getByRole('progressbar')).toHaveAttribute('aria-valuenow', '50');
    // los completados pasan al final
    expect(within(panel).getAllByRole('checkbox').map((c) => c.checked)).toEqual([false, true]);

    await user.click(within(panel).getByRole('button', { name: /Limpiar completados \(1\)/ }));
    expect(within(panel).queryByText('Revisar entregas')).not.toBeInTheDocument();

    await user.click(within(panel).getByRole('button', { name: 'Eliminar pendiente: Llamar a la ficha' }));
    expect(within(panel).getByText(/Sin pendientes/)).toBeInTheDocument();
  });

  it('should not add an empty pending', async () => {
    const user = userEvent.setup();
    render(<PanelNotas idUsuario={1} />);
    const panel = await abrir(user);
    expect(within(panel).getByRole('button', { name: 'Agregar' })).toBeDisabled();
    await user.type(within(panel).getByLabelText('Nuevo pendiente'), '   {Enter}');
    expect(within(panel).getByText(/Sin pendientes/)).toBeInTheDocument();
  });

  it('should show how many pendings are left on the handle', async () => {
    const user = userEvent.setup();
    render(<PanelNotas idUsuario={1} />);
    const panel = await abrir(user);
    await user.type(within(panel).getByLabelText('Nuevo pendiente'), 'uno{Enter}dos{Enter}');
    await user.click(screen.getByRole('button', { name: 'Cerrar notas y pendientes' }));

    expect(screen.getByRole('button', { name: 'Abrir notas y pendientes, 2 por hacer' })).toBeInTheDocument();
  });

  it('should create, edit, pin and delete a note', async () => {
    const user = userEvent.setup();
    render(<PanelNotas idUsuario={1} />);
    const panel = await abrir(user);
    await user.click(within(panel).getByRole('tab', { name: 'Notas' }));

    await user.type(within(panel).getByLabelText('Nueva nota'), 'Reunión con la ficha el viernes');
    await user.click(within(panel).getByRole('button', { name: 'Azul' }));
    await user.click(within(panel).getByRole('button', { name: 'Agregar nota' }));
    expect(within(panel).getByText('Reunión con la ficha el viernes').closest('li')).toHaveClass('notas-nota--azul');

    await user.click(within(panel).getByRole('button', { name: 'Editar nota' }));
    const campo = within(panel).getByLabelText('Editar nota');
    await user.clear(campo);
    await user.type(campo, 'Reunión movida al lunes');
    await user.click(within(panel).getByRole('button', { name: 'Guardar' }));
    expect(within(panel).getByText('Reunión movida al lunes')).toBeInTheDocument();

    await user.click(within(panel).getByRole('button', { name: 'Fijar nota' }));
    expect(within(panel).getByRole('button', { name: 'Quitar de fijadas' })).toHaveAttribute('aria-pressed', 'true');

    // eliminar pide una segunda confirmación
    await user.click(within(panel).getByRole('button', { name: 'Eliminar nota' }));
    expect(within(panel).getByText('Reunión movida al lunes')).toBeInTheDocument();
    await user.click(within(panel).getByRole('button', { name: 'Confirmar eliminar nota' }));
    expect(within(panel).getByText(/Sin notas/)).toBeInTheDocument();
  });

  it('should keep the editing text out when cancelling', async () => {
    const user = userEvent.setup();
    render(<PanelNotas idUsuario={1} />);
    const panel = await abrir(user);
    await user.click(within(panel).getByRole('tab', { name: 'Notas' }));
    await user.type(within(panel).getByLabelText('Nueva nota'), 'original');
    await user.click(within(panel).getByRole('button', { name: 'Agregar nota' }));

    await user.click(within(panel).getByRole('button', { name: 'Editar nota' }));
    await user.type(within(panel).getByLabelText('Editar nota'), ' cambiado');
    await user.click(within(panel).getByRole('button', { name: 'Cancelar' }));

    expect(within(panel).getByText('original')).toBeInTheDocument();
  });

  it('should remember everything for the same user and keep it from other users', async () => {
    const user = userEvent.setup();
    const primera = render(<PanelNotas idUsuario={1} />);
    const panel = await abrir(user);
    await user.type(within(panel).getByLabelText('Nuevo pendiente'), 'Pendiente guardado{Enter}');
    primera.unmount();

    render(<PanelNotas idUsuario={1} />);
    expect(screen.getByRole('button', { name: 'Abrir notas y pendientes, 1 por hacer' })).toBeInTheDocument();
    await abrir(user);
    expect(screen.getByText('Pendiente guardado')).toBeInTheDocument();
  });

  it('should not show another user their notes', async () => {
    const user = userEvent.setup();
    const primera = render(<PanelNotas idUsuario={1} />);
    const panel = await abrir(user);
    await user.type(within(panel).getByLabelText('Nuevo pendiente'), 'Solo mío{Enter}');
    primera.unmount();

    render(<PanelNotas idUsuario={2} />);
    await abrir(user);
    expect(screen.queryByText('Solo mío')).not.toBeInTheDocument();
  });
});

describe('PanelNotas en AppLayout', () => {
  const montar = (usuario) => renderConSesion(<AppLayout />, { usuario });

  it.each([['Administrador'], ['Instructor']])('should be available to the %s', (rol) => {
    montar({ id: 1, nombres: 'Ana', rol });
    expect(screen.getByRole('button', ABRIR)).toBeInTheDocument();
  });

  it('should not be available to an apprentice', () => {
    montar({ id: 3, nombres: 'Carlos', rol: 'Aprendiz' });
    expect(screen.queryByRole('button', ABRIR)).not.toBeInTheDocument();
  });
});
