// =====================================================
// tests/DescripcionProyecto.test.jsx
// El aprendiz con rol "Líder del proyecto" crea y edita la descripción (pestaña Resumen).
// =====================================================
import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Route, Routes } from 'react-router-dom';
import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import ProyectoDetallePage from '../src/pages/ProyectoDetallePage.jsx';
import { esRolLider } from '../src/components/DescripcionProyecto.jsx';
import * as api from '../src/services/api.js';
import { renderConSesion } from './render-con-sesion.jsx';

vi.mock('../src/services/api.js', async (importOriginal) => {
  const real = await importOriginal();
  const stubs = {};
  for (const [nombre, servicio] of Object.entries(real)) {
    if (nombre === 'default') continue;
    stubs[nombre] = Object.fromEntries(Object.keys(servicio).map((f) => [f, vi.fn()]));
  }
  return stubs;
});

const vacio = () => Promise.resolve({ data: { data: [] } });
const APRENDIZ = { id: 4, nombres: 'Carlos', apellidos: 'Herrera', rol: 'Aprendiz' };
const INSTRUCTOR = { id: 2, nombres: 'Laura', apellidos: 'Gómez', rol: 'Instructor' };
const PROYECTO = { id_proyecto: 1, nombre: 'SGP SENA', instructor: 'Laura Gómez', estado: 'Activo', porcentaje_avance: '40.00', descripcion: 'Gestión de proyectos formativos' };
const miembro = (rol, id = 4) => ({ id_equipo: 9, id_usuario: id, nombre_usuario: 'Carlos Herrera', correo: 'c@sena.edu.co', rol: 'Aprendiz', rol_en_equipo: rol });

function abrir(usuario = APRENDIZ, equipo = [miembro('Líder del proyecto')], proyecto = PROYECTO) {
  api.proyectosService.getById.mockResolvedValue({ data: { data: proyecto } });
  api.equiposService.getByProyecto.mockResolvedValue({ data: { data: equipo } });
  return renderConSesion(
    <Routes><Route path="/proyectos/:id" element={<ProyectoDetallePage />} /></Routes>,
    { usuario, ruta: '/proyectos/1' },
  );
}

beforeAll(() => { Element.prototype.scrollIntoView = vi.fn(); });
beforeEach(() => {
  vi.clearAllMocks();
  for (const servicio of Object.values(api)) for (const f of Object.values(servicio)) f.mockImplementation(vacio);
  api.proyectosService.updateDescripcion.mockResolvedValue({ data: { success: true } });
});

describe('esRolLider', () => {
  it('should accept the leader role ignoring case and spaces, and nothing else', () => {
    expect(esRolLider('Líder del proyecto')).toBe(true);
    expect(esRolLider('  líder DEL proyecto ')).toBe(true);
    expect(esRolLider('Líder técnico')).toBe(false);
    expect(esRolLider('Desarrollador')).toBe(false);
    expect(esRolLider(null)).toBe(false);
  });
});

describe('Descripción del proyecto en el Resumen', () => {
  it('should let the leader edit it and show the saved text at once', async () => {
    const user = userEvent.setup();
    abrir();
    expect(await screen.findByText('Gestión de proyectos formativos')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /Editar descripción/ }));
    const campo = screen.getByLabelText('Descripción del proyecto');
    expect(campo).toHaveFocus();
    expect(screen.getByRole('button', { name: 'Guardar descripción' })).toBeDisabled(); // sin cambios
    await user.clear(campo);
    await user.type(campo, '  Plataforma para seguir los proyectos del SENA  ');
    await user.click(screen.getByRole('button', { name: 'Guardar descripción' }));

    expect(api.proyectosService.updateDescripcion).toHaveBeenCalledWith('1', 'Plataforma para seguir los proyectos del SENA');
    expect(await screen.findByText('Plataforma para seguir los proyectos del SENA')).toBeInTheDocument();
    expect(screen.getByRole('status')).toHaveTextContent('Descripción guardada');
    expect(screen.queryByLabelText('Descripción del proyecto')).not.toBeInTheDocument();
  });

  it('should offer to add one when the project has none', async () => {
    const user = userEvent.setup();
    abrir(APRENDIZ, [miembro('líder del proyecto')], { ...PROYECTO, descripcion: null });

    expect(await screen.findByText(/Este proyecto aún no tiene descripción/)).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /Agregar descripción/ }));
    await user.type(screen.getByLabelText('Descripción del proyecto'), 'Primera descripción');
    await user.click(screen.getByRole('button', { name: 'Guardar descripción' }));

    expect(api.proyectosService.updateDescripcion).toHaveBeenCalledWith('1', 'Primera descripción');
  });

  it('should not save an empty description and should discard the changes when cancelling', async () => {
    const user = userEvent.setup();
    abrir();
    await user.click(await screen.findByRole('button', { name: /Editar descripción/ }));
    await user.clear(screen.getByLabelText('Descripción del proyecto'));
    expect(screen.getByRole('button', { name: 'Guardar descripción' })).toBeDisabled();

    await user.type(screen.getByLabelText('Descripción del proyecto'), 'Algo que no se guarda');
    await user.click(screen.getByRole('button', { name: 'Cancelar' }));

    expect(api.proyectosService.updateDescripcion).not.toHaveBeenCalled();
    expect(screen.getByText('Gestión de proyectos formativos')).toBeInTheDocument();
  });

  it('should show the backend message and keep the editor open when saving fails', async () => {
    const user = userEvent.setup();
    api.proyectosService.updateDescripcion.mockRejectedValue({ response: { data: { message: 'Solo el líder del proyecto o el instructor responsable pueden editar la descripción' } } });
    abrir();
    await user.click(await screen.findByRole('button', { name: /Editar descripción/ }));
    await user.type(screen.getByLabelText('Descripción del proyecto'), ' ampliada');
    await user.click(screen.getByRole('button', { name: 'Guardar descripción' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('Solo el líder del proyecto');
    expect(screen.getByLabelText('Descripción del proyecto')).toHaveValue('Gestión de proyectos formativos ampliada');
  });

  it.each([
    ['an apprentice with another role', APRENDIZ, [miembro('Desarrollador')]],
    ['an apprentice without a role', APRENDIZ, [miembro(null)]],
    ['the leader of another apprentice', APRENDIZ, [miembro('Líder del proyecto', 99)]],
    ['the instructor', INSTRUCTOR, [miembro('Líder del proyecto', 2)]],
  ])('should not offer to edit it to %s', async (_c, usuario, equipo) => {
    abrir(usuario, equipo);
    expect(await screen.findByText('Gestión de proyectos formativos')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /descripción/i })).not.toBeInTheDocument();
  });

  it('should show the description in its own section, rendering Markdown for everyone', async () => {
    abrir(APRENDIZ, [miembro('Desarrollador')], { ...PROYECTO, descripcion: '# Objetivo\n\nUn **sistema** con:\n\n- roles\n- reportes' });

    const seccion = await screen.findByRole('region', { name: 'Descripción' });
    expect(seccion.querySelector('h3')).toHaveTextContent('Objetivo');
    expect(seccion.querySelector('.md strong')).toHaveTextContent('sistema');
    expect(seccion.querySelectorAll('li')).toHaveLength(2);
    // ya no está dentro de "Información general"
    expect(screen.getByText('Información general').closest('.card')).not.toContainElement(seccion);
  });

  it('should let the leader use the format tools and preview the result before saving', async () => {
    const user = userEvent.setup();
    abrir(APRENDIZ, [miembro('Líder del proyecto')], { ...PROYECTO, descripcion: 'Base' });
    await user.click(await screen.findByRole('button', { name: /Editar descripción/ }));

    const campo = screen.getByLabelText('Descripción del proyecto');
    await user.clear(campo);
    await user.click(screen.getByRole('button', { name: 'Negrita' }));
    expect(campo).toHaveValue('**texto en negrita**');
    await user.type(campo, '{End}{Enter}{Enter}- punto uno');

    await user.click(screen.getByRole('tab', { name: 'Vista previa' }));
    const previa = screen.getByLabelText('Vista previa');
    expect(previa.querySelector('strong')).toHaveTextContent('texto en negrita');
    expect(previa.querySelector('li')).toHaveTextContent('punto uno');
    expect(screen.queryByLabelText('Descripción del proyecto')).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Guardar descripción' }));
    expect(api.proyectosService.updateDescripcion).toHaveBeenCalledWith('1', '**texto en negrita**\n\n- punto uno');
  });
});
