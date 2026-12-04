import { fireEvent, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { Route, Routes } from 'react-router-dom';
import AppLayout from '../src/components/AppLayout.jsx';
import { renderConSesion } from './render-con-sesion.jsx';

// Stub: NotificacionesProvider pide las notificaciones al montar. Sin esto el test salía a la red
// real (ECONNREFUSED 127.0.0.1:3000) y dependía de que no hubiera un backend corriendo.
vi.mock('../src/services/api.js', () => ({
  notificacionesService: { getByUsuario: vi.fn().mockResolvedValue({ data: { data: [] } }) },
}));

const INSTRUCTOR = { id: 2, nombres: 'Laura', apellidos: 'Gómez', rol: 'Instructor' };

function renderLayout(usuario = INSTRUCTOR) {
  return renderConSesion(
    <Routes>
      <Route path="/login" element={<h1>Pantalla de login</h1>} />
      <Route path="/*" element={<AppLayout />}>
        <Route path="dashboard" element={<h1>Inicio</h1>} />
      </Route>
    </Routes>,
    { usuario, ruta: '/dashboard' },
  );
}

beforeEach(() => {
  localStorage.clear();
});

describe('AppLayout', () => {
  it('should show the initials, name and role of the logged user', () => {
    renderLayout();

    expect(screen.getByText('LG')).toBeInTheDocument();
    expect(screen.getByText('Instructor')).toBeInTheDocument();
  });

  it('should render a single sliding indicator for the active menu item', () => {
    const { container } = renderLayout();

    const indicadores = container.querySelectorAll('.nav-indicador');
    expect(indicadores).toHaveLength(1);
    expect(indicadores[0]).toHaveAttribute('aria-hidden', 'true');
    expect(container.querySelector('.nav-link.active')).toBeInTheDocument();
  });

  it('should ask for confirmation before closing the session', async () => {
    // Arrange
    const user = userEvent.setup();
    renderLayout();

    // Act
    await user.click(screen.getByRole('button', { name: /Cerrar sesión/ }));

    // Assert: todavía hay sesión hasta confirmar
    expect(screen.getByRole('heading', { name: '¿Cerrar sesión?' })).toBeInTheDocument();
    expect(localStorage.getItem('sgp_usuario')).not.toBeNull();
  });

  it('should clear the session and go to the login after confirming', async () => {
    const user = userEvent.setup();
    renderLayout();

    await user.click(screen.getByRole('button', { name: /Cerrar sesión/ }));
    await user.click(screen.getByRole('button', { name: 'Sí, cerrar sesión' }));

    expect(screen.getByRole('heading', { name: 'Pantalla de login' })).toBeInTheDocument();
    expect(localStorage.getItem('sgp_usuario')).toBeNull();
  });

  it('should remember the collapsed menu in this browser', async () => {
    const user = userEvent.setup();
    renderLayout();

    await user.click(screen.getByRole('button', { name: 'Contraer menú' }));

    expect(screen.getByRole('button', { name: 'Expandir menú' })).toHaveAttribute('aria-expanded', 'false');
    expect(localStorage.getItem('sgp_sidebar_contraido')).toBe('1');
  });
});

describe('AppLayout: luz sobre las tarjetas', () => {
  it('should store the mouse position on the card under the pointer', () => {
    const { container } = renderLayout();
    const main = container.querySelector('main');
    const tarjeta = document.createElement('div');
    tarjeta.className = 'stat-card';
    tarjeta.getBoundingClientRect = () => ({ left: 100, top: 50, width: 200, height: 80 });
    main.appendChild(tarjeta);

    fireEvent.mouseMove(tarjeta, { clientX: 130, clientY: 70 });

    expect(tarjeta.style.getPropertyValue('--mx')).toBe('30px');
    expect(tarjeta.style.getPropertyValue('--my')).toBe('20px');
  });

  it('should ignore the mouse when it is not over a card', () => {
    const { container } = renderLayout();
    const main = container.querySelector('main');

    expect(() => fireEvent.mouseMove(main, { clientX: 10, clientY: 10 })).not.toThrow();
  });
});
