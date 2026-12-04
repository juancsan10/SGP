// =====================================================
// tests/FotoPerfil.test.jsx
// Menú de la cuenta (contraído por defecto) en el menú lateral.
// =====================================================
import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import AppLayout from '../src/components/AppLayout.jsx';
import { renderConSesion } from './render-con-sesion.jsx';

vi.mock('../src/services/api.js', () => ({
  notificacionesService: { getByUsuario: vi.fn().mockResolvedValue({ data: { data: [] } }) },
}));
const LAURA = { id: 2, nombres: 'Laura', apellidos: 'Gómez', rol: 'Instructor' };
const montar = (usuario = LAURA) => renderConSesion(
  <Routes><Route path="/*" element={<AppLayout />}><Route path="dashboard" element={<h1>Inicio</h1>} /></Route></Routes>,
  { usuario, ruta: '/dashboard' },
);
const bloqueUsuario = () => screen.getByRole('button', { name: /Laura/ });

beforeEach(() => localStorage.clear());

describe('menú de la cuenta', () => {
  it('should start collapsed, with the palette option hidden', () => {
    montar();
    expect(bloqueUsuario()).toHaveAttribute('aria-expanded', 'false');
    expect(screen.queryByRole('button', { name: 'Paleta de colores' })).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Cerrar sesión/ })).toBeInTheDocument(); // sigue a la vista
  });

  it('should expand and collapse from the user block', async () => {
    const user = userEvent.setup();
    montar();
    await user.click(bloqueUsuario());
    expect(bloqueUsuario()).toHaveAttribute('aria-expanded', 'true');
    expect(screen.getByRole('button', { name: /Paleta de colores/ })).toBeInTheDocument();

    await user.click(bloqueUsuario());
    expect(screen.queryByRole('button', { name: /Paleta de colores/ })).not.toBeInTheDocument();
  });
});

