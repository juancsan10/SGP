import { screen, waitFor, fireEvent } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { Routes, Route, useLocation } from 'react-router-dom';
import BusquedaGlobal, { BotonBusqueda } from '../src/components/BusquedaGlobal.jsx';
import { renderConSesion } from './render-con-sesion.jsx';
import { proyectosService, usuariosService } from '../src/services/api.js';

vi.mock('../src/services/api.js', () => ({
  proyectosService: { getAll: vi.fn() },
  usuariosService: { getAll: vi.fn() },
}));

const ADMIN = { id: 1, nombres: 'Diana', apellidos: 'Ríos', rol: 'Administrador' };
const APRENDIZ = { id: 3, nombres: 'Carlos', apellidos: 'Herrera', rol: 'Aprendiz' };
const PROYECTOS = [
  { id_proyecto: 5, nombre: 'Sistema de inventario', estado: 'Activo' },
  { id_proyecto: 6, nombre: 'Tienda virtual', estado: 'Planeado' },
];
const ANA = { id_usuario: 7, nombres: 'Ana', apellidos: 'Ruiz', correo: 'ana@sgpsena.local', identificacion: '1012345678', rol: 'Aprendiz' };

function Ubicacion() {
  const l = useLocation();
  return <div data-testid="ruta">{l.pathname + l.search}</div>;
}

function montar(usuario = ADMIN) {
  return renderConSesion(
    <>
      <BotonBusqueda>Buscar…</BotonBusqueda>
      <BusquedaGlobal />
      <Routes><Route path="*" element={<Ubicacion />} /></Routes>
    </>,
    { usuario },
  );
}

beforeEach(() => {
  vi.clearAllMocks();
  proyectosService.getAll.mockResolvedValue({ data: { data: PROYECTOS } });
  usuariosService.getAll.mockResolvedValue({ data: { data: [ANA] } });
});

describe('BusquedaGlobal', () => {
  it('should open with Ctrl+K and close with Escape', async () => {
    montar();
    expect(screen.queryByRole('dialog', { name: 'Búsqueda global' })).not.toBeInTheDocument();

    fireEvent.keyDown(window, { key: 'k', ctrlKey: true });
    expect(await screen.findByRole('dialog', { name: 'Búsqueda global' })).toBeInTheDocument();
    expect(screen.getByRole('combobox', { name: 'Buscar' })).toHaveFocus();

    fireEvent.keyDown(screen.getByRole('combobox', { name: 'Buscar' }), { key: 'Escape' });
    expect(screen.queryByRole('dialog', { name: 'Búsqueda global' })).not.toBeInTheDocument();
  });

  it('should open from the button', async () => {
    const user = userEvent.setup();
    montar();

    await user.click(screen.getByRole('button', { name: /Buscar…/ }));

    expect(await screen.findByRole('dialog', { name: 'Búsqueda global' })).toBeInTheDocument();
  });

  it('should find projects ignoring accents and case, and open one with Enter', async () => {
    const user = userEvent.setup();
    montar();
    fireEvent.keyDown(window, { key: 'k', ctrlKey: true });

    await user.type(await screen.findByRole('combobox', { name: 'Buscar' }), 'INVENTARIO');
    expect(await screen.findByRole('option', { name: /Sistema de inventario/ })).toBeInTheDocument();
    expect(screen.queryByRole('option', { name: /Tienda virtual/ })).not.toBeInTheDocument();

    await user.keyboard('{Enter}');

    expect(screen.getByTestId('ruta')).toHaveTextContent('/proyectos/5');
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('should search users on the server and send the cc to the Usuarios page', async () => {
    const user = userEvent.setup();
    montar();
    fireEvent.keyDown(window, { key: 'k', ctrlKey: true });

    await user.type(await screen.findByRole('combobox', { name: 'Buscar' }), '1012345');
    await waitFor(() => expect(usuariosService.getAll).toHaveBeenCalledWith({ q: '1012345', limit: 5 }));
    await user.click(await screen.findByRole('option', { name: /Ana Ruiz/ }));

    expect(screen.getByTestId('ruta')).toHaveTextContent('/usuarios?q=1012345678');
  });

  it('should move with the arrow keys', async () => {
    const user = userEvent.setup();
    montar();
    fireEvent.keyDown(window, { key: 'k', ctrlKey: true });
    await screen.findByRole('option', { name: /Sistema de inventario/ });

    await user.keyboard('{ArrowDown}');

    expect(screen.getByRole('option', { name: /Tienda virtual/ })).toHaveAttribute('aria-selected', 'true');
  });

  it('should go to a section of the menu', async () => {
    const user = userEvent.setup();
    montar();
    fireEvent.keyDown(window, { key: 'k', ctrlKey: true });

    await user.type(await screen.findByRole('combobox', { name: 'Buscar' }), 'calend');
    await user.keyboard('{Enter}');

    expect(screen.getByTestId('ruta')).toHaveTextContent('/calendario');
  });

  it('should not look for users when the person is an apprentice', async () => {
    const user = userEvent.setup();
    montar(APRENDIZ);
    fireEvent.keyDown(window, { key: 'k', ctrlKey: true });

    await user.type(await screen.findByRole('combobox', { name: 'Buscar' }), 'ana');
    await new Promise((r) => setTimeout(r, 400));

    expect(usuariosService.getAll).not.toHaveBeenCalled();
  });

  it('should say so when there are no results', async () => {
    usuariosService.getAll.mockResolvedValue({ data: { data: [] } });
    const user = userEvent.setup();
    montar();
    fireEvent.keyDown(window, { key: 'k', ctrlKey: true });

    await user.type(await screen.findByRole('combobox', { name: 'Buscar' }), 'zzzz');

    expect(await screen.findByText(/Sin resultados para «zzzz»/)).toBeInTheDocument();
  });

  it('should send rol and estado filters to the server', async () => {
    const user = userEvent.setup();
    montar();
    fireEvent.keyDown(window, { key: 'k', ctrlKey: true });

    await user.type(await screen.findByRole('combobox', { name: 'Buscar' }), 'rol:instructor estado:activo');

    await waitFor(() => expect(usuariosService.getAll).toHaveBeenCalledWith({ rol: 'Instructor', estado: 'true', limit: 5 }));
    expect(screen.queryByRole('option', { name: /Sistema de inventario/ })).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Quitar filtro rol' })).toBeInTheDocument();
  });

  it('should filter projects by progress and skip the users', async () => {
    proyectosService.getAll.mockResolvedValue({ data: { data: [
      { id_proyecto: 5, nombre: 'Sistema de inventario', estado: 'Activo', porcentaje_avance: 78 },
      { id_proyecto: 6, nombre: 'Tienda virtual', estado: 'Activo', porcentaje_avance: 20 },
    ] } });
    const user = userEvent.setup();
    montar();
    fireEvent.keyDown(window, { key: 'k', ctrlKey: true });

    await user.type(await screen.findByRole('combobox', { name: 'Buscar' }), 'avance:>50');

    expect(await screen.findByRole('option', { name: /Sistema de inventario/ })).toBeInTheDocument();
    expect(screen.queryByRole('option', { name: /Tienda virtual/ })).not.toBeInTheDocument();
    expect(usuariosService.getAll).not.toHaveBeenCalled();
  });

  it('should remove a filter with its chip', async () => {
    const user = userEvent.setup();
    montar();
    fireEvent.keyDown(window, { key: 'k', ctrlKey: true });
    const campo = await screen.findByRole('combobox', { name: 'Buscar' });
    await user.type(campo, 'inve avance:>50');

    await user.click(screen.getByRole('button', { name: 'Quitar filtro avance' }));

    expect(campo).toHaveValue('inve');
  });

  it('should add a filter from the suggestion buttons', async () => {
    const user = userEvent.setup();
    montar();
    fireEvent.keyDown(window, { key: 'k', ctrlKey: true });
    const campo = await screen.findByRole('combobox', { name: 'Buscar' });

    await user.click(screen.getByRole('button', { name: '+ estado' }));

    expect(campo).toHaveValue('estado:');
  });

  it('should change the scope with Tab and show only users', async () => {
    const user = userEvent.setup();
    montar();
    fireEvent.keyDown(window, { key: 'k', ctrlKey: true });
    await user.type(await screen.findByRole('combobox', { name: 'Buscar' }), 'ana');
    await screen.findByRole('option', { name: /Ana Ruiz/ });

    await user.keyboard('{Tab}{Tab}'); // Todo → Proyectos → Usuarios

    expect(screen.getByRole('tab', { name: 'Usuarios' })).toHaveAttribute('aria-selected', 'true');
    expect(screen.queryByRole('option', { name: /Sistema de inventario/ })).not.toBeInTheDocument();
    expect(await screen.findByRole('option', { name: /Ana Ruiz/ })).toBeInTheDocument();
  });

  it('should offer to see all the users in the Usuarios page with the filters', async () => {
    const user = userEvent.setup();
    montar();
    fireEvent.keyDown(window, { key: 'k', ctrlKey: true });

    await user.type(await screen.findByRole('combobox', { name: 'Buscar' }), 'rol:aprendiz');
    await user.click(await screen.findByRole('option', { name: /Ver todos en Usuarios/ }));

    expect(screen.getByTestId('ruta')).toHaveTextContent('/usuarios?rol=Aprendiz');
  });
});
