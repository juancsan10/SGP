// =====================================================
// tests/CampanaSacude.test.jsx
// La campana del menú se sacude cuando llega un aviso en vivo,
// pero no por las notificaciones que ya existían al cargar.
// =====================================================
import { act, render, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import AppLayout from '../src/components/AppLayout.jsx';
import { AuthProvider } from '../src/context/AuthContext.jsx';
import { NotificacionesProvider } from '../src/context/NotificacionesContext.jsx';
import { notificacionesService } from '../src/services/api.js';

vi.mock('../src/services/api.js', () => ({
  notificacionesService: { getByUsuario: vi.fn(), marcarLeida: vi.fn(), marcarTodasLeidas: vi.fn() },
}));

class WebSocketFalso {
  static CONNECTING = 0;
  static OPEN = 1;
  static CLOSED = 3;
  static creados = [];
  constructor(url) { this.url = url; this.readyState = 0; WebSocketFalso.creados.push(this); }
  abrir() { this.readyState = 1; this.onopen?.(); }
  recibir(mensaje) { this.onmessage?.({ data: JSON.stringify(mensaje) }); }
  close() { this.readyState = 3; this.onclose?.({ code: 1000 }); }
}

const NUEVA = { id_notificacion: 10, titulo: 'Nueva tarea', mensaje: 'Diseñar el login', tipo: 'tarea', prioridad: 'Alta', leida: 0 };

async function montar(existentes = []) {
  notificacionesService.getByUsuario.mockResolvedValue({ data: { data: existentes } });
  localStorage.setItem('sgp_usuario', JSON.stringify({ id: 4, nombres: 'Carlos', apellidos: 'Pérez', rol: 'Aprendiz' }));
  localStorage.setItem('sgp_token', 'token.de.prueba');
  const vista = render(
    <AuthProvider>
      <NotificacionesProvider>
        <MemoryRouter initialEntries={['/dashboard']}>
          <Routes>
            <Route path="/*" element={<AppLayout />}>
              <Route path="dashboard" element={<h1>Inicio</h1>} />
            </Route>
          </Routes>
        </MemoryRouter>
      </NotificacionesProvider>
    </AuthProvider>,
  );
  await waitFor(() => expect(notificacionesService.getByUsuario).toHaveBeenCalled());
  await act(async () => {});
  return vista;
}

const campana = (contenedor) =>
  [...contenedor.querySelectorAll('.nav-link')].find((b) => b.textContent.includes('Notificaciones'))?.querySelector('.icon');

beforeEach(() => {
  localStorage.clear();
  WebSocketFalso.creados = [];
  vi.stubGlobal('WebSocket', WebSocketFalso);
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.clearAllMocks();
});

describe('campana de notificaciones', () => {
  it('should not shake for notifications that already existed when the page loaded', async () => {
    const { container } = await montar([{ id_notificacion: 1, leida: 0 }, { id_notificacion: 2, leida: 0 }]);

    expect(campana(container)).toBeInTheDocument();
    expect(campana(container)).not.toHaveClass('campana-sacude');
  });

  it('should shake when a new notification arrives live and stop after a second', async () => {
    const { container } = await montar();
    act(() => WebSocketFalso.creados.at(-1).abrir());

    vi.useFakeTimers({ shouldAdvanceTime: true });
    act(() => WebSocketFalso.creados.at(-1).recibir({ type: 'NUEVA_NOTIFICACION', data: NUEVA }));
    expect(campana(container)).toHaveClass('campana-sacude');

    await act(async () => { vi.advanceTimersByTime(1100); });
    expect(campana(container)).not.toHaveClass('campana-sacude');
  });
});
