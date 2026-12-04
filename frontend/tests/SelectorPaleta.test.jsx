// =====================================================
// tests/SelectorPaleta.test.jsx
// Elegir la paleta desde el menú: se aplica al instante, se recuerda por usuario
// y no mezcla a un usuario con otro.
// =====================================================
import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import AppLayout from '../src/components/AppLayout.jsx';
import { renderConSesion } from './render-con-sesion.jsx';

vi.mock('../src/services/api.js', () => ({
  notificacionesService: { getByUsuario: vi.fn().mockResolvedValue({ data: { data: [] } }) },
}));

const LAURA = { id: 2, nombres: 'Laura', apellidos: 'Gómez', rol: 'Instructor' };
const PEDRO = { id: 9, nombres: 'Pedro', apellidos: 'Ruiz', rol: 'Aprendiz' };

function montar(usuario = LAURA) {
  const vista = renderConSesion(
    <Routes>
      <Route path="/*" element={<AppLayout />}>
        <Route path="dashboard" element={<h1>Inicio</h1>} />
      </Route>
    </Routes>,
    { usuario, ruta: '/dashboard' },
  );
  return { ...vista, layout: () => vista.container.querySelector('.app-layout') };
}

// renderConSesion limpia el almacenamiento: para precargar una paleta se guarda después de limpiar
function montarConPaleta(usuario, paleta) {
  const original = Storage.prototype.getItem;
  Storage.prototype.getItem = function (clave) {
    return clave === `sgp_paleta_${usuario.id}` ? paleta : original.call(this, clave);
  };
  try { return montar(usuario); } finally { Storage.prototype.getItem = original; }
}

beforeEach(() => localStorage.clear());

// El menú de la cuenta empieza contraído: se despliega con el bloque del usuario
async function abrirMenuCuenta(user) {
  await user.click(screen.getByRole('button', { name: /Laura|Pedro/ }));
}

describe('selector de paleta', () => {
  it('should use the role color when no palette was chosen', () => {
    const { layout } = montar();

    expect(layout()).not.toHaveAttribute('data-paleta');
  });

  it('should open from the menu, apply the palette at once and remember it for the user', async () => {
    const user = userEvent.setup();
    const { layout } = montar();

    await abrirMenuCuenta(user);
    await user.click(screen.getByRole('button', { name: /Paleta de colores/ }));
    const dialogo = screen.getByRole('dialog', { name: 'Paleta de colores' });
    await user.click(within(dialogo).getByRole('button', { name: /Océano/ }));

    expect(layout()).toHaveAttribute('data-paleta', 'oceano');
    expect(within(dialogo).getByRole('button', { name: /Océano/ })).toHaveAttribute('aria-pressed', 'true');
    expect(within(dialogo).getByRole('button', { name: /Por rol/ })).toHaveAttribute('aria-pressed', 'false');
    expect(localStorage.getItem('sgp_paleta_2')).toBe('oceano');
  });

  it('should go back to the role color and forget the choice', async () => {
    const user = userEvent.setup();
    const { layout } = montar();
    await abrirMenuCuenta(user);
    await user.click(screen.getByRole('button', { name: /Paleta de colores/ }));
    const dialogo = screen.getByRole('dialog', { name: 'Paleta de colores' });
    await user.click(within(dialogo).getByRole('button', { name: /Rosa/ }));

    await user.click(within(dialogo).getByRole('button', { name: /Por rol/ }));

    expect(layout()).not.toHaveAttribute('data-paleta');
    expect(localStorage.getItem('sgp_paleta_2')).toBeNull();
  });

  it('should close with "Listo" and with Escape', async () => {
    const user = userEvent.setup();
    montar();

    await abrirMenuCuenta(user);
    await user.click(screen.getByRole('button', { name: /Paleta de colores/ }));
    await user.click(screen.getByRole('button', { name: 'Listo' }));
    expect(screen.queryByRole('dialog', { name: 'Paleta de colores' })).not.toBeInTheDocument();

    // el menú sigue desplegado: se vuelve a abrir la paleta directamente
    await user.click(screen.getByRole('button', { name: /Paleta de colores/ }));
    await user.keyboard('{Escape}');
    expect(screen.queryByRole('dialog', { name: 'Paleta de colores' })).not.toBeInTheDocument();
  });

  it('should load the palette saved for that user and ignore the one of another user', () => {
    const { layout } = montarConPaleta(PEDRO, 'violeta');

    expect(layout()).toHaveAttribute('data-paleta', 'violeta');
  });

  it('should ignore a saved palette that does not exist anymore', () => {
    const { layout } = montarConPaleta(LAURA, 'paleta-borrada');

    expect(layout()).not.toHaveAttribute('data-paleta');
  });
});
