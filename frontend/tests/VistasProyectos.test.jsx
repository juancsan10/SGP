// =====================================================
// tests/VistasProyectos.test.jsx
// Proyectos: tarjetas, tablero por estado y lista (Administrador e Instructor).
// =====================================================
import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import ProyectosPage from '../src/pages/ProyectosPage.jsx';
import { proyectosService, usuariosService } from '../src/services/api.js';
import { renderConSesion } from './render-con-sesion.jsx';

vi.mock('../src/services/api.js', () => ({
  proyectosService: { getAll: vi.fn(), create: vi.fn() },
  usuariosService: { getAll: vi.fn() },
}));

const ADMIN = { id: 1, nombres: 'Diana', rol: 'Administrador' };
const INSTRUCTOR = { id: 2, nombres: 'Laura', rol: 'Instructor' };
const APRENDIZ = { id: 4, nombres: 'Carlos', rol: 'Aprendiz' };
const PROYECTOS = [
  { id_proyecto: 1, nombre: 'SGP SENA', instructor: 'Laura Gómez', estado: 'Activo', porcentaje_avance: '40.00', fecha_inicio: '2026-02-01' },
  { id_proyecto: 2, nombre: 'App de citas', instructor: 'Miguel Torres', estado: 'Finalizado', porcentaje_avance: '100.00', fecha_inicio: '2026-01-10' },
  { id_proyecto: 3, nombre: 'Tienda virtual', instructor: 'Laura Gómez', estado: 'Activo', porcentaje_avance: '20.00', fecha_inicio: '2026-03-01' },
  { id_proyecto: 4, nombre: 'Inventario', instructor: 'Miguel Torres', estado: 'En Planificación', porcentaje_avance: '0.00', fecha_inicio: '2026-04-01' },
];

// renderConSesion limpia el almacenamiento: para precargar la vista se hace una vez montado
function montar(usuario = INSTRUCTOR, { ruta = '/proyectos' } = {}) {
  proyectosService.getAll.mockResolvedValue({ data: { data: PROYECTOS } });
  usuariosService.getAll.mockResolvedValue({ data: { data: [] } });
  return renderConSesion(
    <Routes>
      <Route path="/proyectos" element={<ProyectosPage />} />
      <Route path="/proyectos/:id" element={<h1>Detalle del proyecto</h1>} />
    </Routes>,
    { usuario, ruta },
  );
}

beforeEach(() => vi.clearAllMocks());

describe('Proyectos: formas de ver', () => {
  it.each([['Administrador', ADMIN], ['Instructor', INSTRUCTOR]])('should offer the view selector to the %s', async (_rol, usuario) => {
    montar(usuario);
    await screen.findByText('SGP SENA');

    const formas = screen.getByRole('group', { name: 'Forma de ver los proyectos' });
    expect(within(formas).getByRole('button', { name: /Tarjetas/ })).toHaveAttribute('aria-pressed', 'true');
    expect(within(formas).getByRole('button', { name: /Tablero/ })).toBeInTheDocument();
    expect(within(formas).getByRole('button', { name: /Lista/ })).toBeInTheDocument();
  });

  it('should not offer it to an apprentice, who keeps the usual cards', async () => {
    const { container } = montar(APRENDIZ);
    await screen.findByText('SGP SENA');

    expect(screen.queryByRole('group', { name: 'Forma de ver los proyectos' })).not.toBeInTheDocument();
    expect(container.querySelector('.projects-grid')).toBeInTheDocument();
  });

  it('should fix the number of columns of the cards and remember it', async () => {
    const user = userEvent.setup();
    const { container } = montar();
    await screen.findByText('SGP SENA');
    expect(container.querySelector('.projects-grid')).not.toHaveAttribute('data-cols');

    await user.click(screen.getByRole('button', { name: '4 columnas' }));

    expect(container.querySelector('.projects-grid')).toHaveAttribute('data-cols', '4');
    expect(screen.getByRole('button', { name: '4 columnas' })).toHaveAttribute('aria-pressed', 'true');
    expect(JSON.parse(localStorage.getItem('sgp_vista_proyectos_2'))).toEqual({ vista: 'tarjetas', columnas: 4 });
  });

  it('should show one column per state in the board, with the projects of each state', async () => {
    const user = userEvent.setup();
    montar();
    await screen.findByText('SGP SENA');

    await user.click(screen.getByRole('button', { name: /Tablero/ }));

    const activo = screen.getByRole('region', { name: 'Activo: 2 proyectos' });
    expect(within(activo).getByText('SGP SENA')).toBeInTheDocument();
    expect(within(activo).getByText('Tienda virtual')).toBeInTheDocument();
    expect(screen.getByRole('region', { name: 'En Planificación: 1 proyecto' })).toBeInTheDocument();
    expect(screen.getByRole('region', { name: 'En Revisión: 0 proyectos' })).toHaveTextContent('Sin proyectos');
    expect(screen.queryByRole('group', { name: 'Columnas de las tarjetas' })).not.toBeInTheDocument();
  });

  it('should show a table in the list view and open a project from its row', async () => {
    const user = userEvent.setup();
    montar();
    await screen.findByText('SGP SENA');

    await user.click(screen.getByRole('button', { name: /Lista/ }));
    expect(screen.getByRole('columnheader', { name: 'Proyecto' })).toBeInTheDocument();
    expect(screen.getAllByRole('row')).toHaveLength(PROYECTOS.length + 1);

    await user.click(screen.getByText('App de citas'));
    expect(await screen.findByRole('heading', { name: 'Detalle del proyecto' })).toBeInTheDocument();
  });

  it('should open a project from its card in the board', async () => {
    const user = userEvent.setup();
    montar();
    await screen.findByText('SGP SENA');
    await user.click(screen.getByRole('button', { name: /Tablero/ }));

    const planificacion = screen.getByRole('region', { name: 'En Planificación: 1 proyecto' });
    await user.click(within(planificacion).getByRole('button', { name: 'Ver detalles' }));

    expect(await screen.findByRole('heading', { name: 'Detalle del proyecto' })).toBeInTheDocument();
  });

  it('should apply the search to every view', async () => {
    const user = userEvent.setup();
    montar();
    await screen.findByText('SGP SENA');
    await user.click(screen.getByRole('button', { name: /Tablero/ }));

    await user.type(screen.getByPlaceholderText(/Buscar por nombre/), 'Inventario');

    expect(screen.getByRole('region', { name: 'En Planificación: 1 proyecto' })).toBeInTheDocument();
    expect(screen.getByRole('region', { name: 'Activo: 0 proyectos' })).toBeInTheDocument();
    expect(screen.queryByText('SGP SENA')).not.toBeInTheDocument();
  });

  it('should come back with the view the user chose last time', async () => {
    const user = userEvent.setup();
    const primera = montar();
    await screen.findByText('SGP SENA');
    await user.click(screen.getByRole('button', { name: /Tablero/ }));
    const guardado = localStorage.getItem('sgp_vista_proyectos_2');
    primera.unmount();

    // Nueva visita: renderConSesion limpia el almacenamiento, así que se vuelve a guardar la preferencia
    proyectosService.getAll.mockResolvedValue({ data: { data: PROYECTOS } });
    usuariosService.getAll.mockResolvedValue({ data: { data: [] } });
    const original = Storage.prototype.getItem;
    Storage.prototype.getItem = function (clave) { return clave === 'sgp_vista_proyectos_2' ? guardado : original.call(this, clave); };
    try {
      montar();
      expect(await screen.findByRole('region', { name: 'Activo: 2 proyectos' })).toBeInTheDocument();
    } finally {
      Storage.prototype.getItem = original;
    }
  });
});
