// =====================================================
// tests/FotoPerfil.test.jsx
// Foto de perfil en el menú lateral (se abre desde el menú de la cuenta).
// =====================================================
import { screen, within, fireEvent, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import AppLayout from '../src/components/AppLayout.jsx';
import { renderConSesion } from './render-con-sesion.jsx';

vi.mock('../src/services/api.js', () => ({
  notificacionesService: { getByUsuario: vi.fn().mockResolvedValue({ data: { data: [] } }) },
}));
vi.mock('../src/utils/foto.js', async (importOriginal) => {
  const real = await importOriginal();
  return { ...real, procesarFoto: vi.fn() };
});
import { procesarFoto } from '../src/utils/foto.js';

const FOTO = 'data:image/jpeg;base64,/9j/4AAQSkZJRgABAQ==';
const LAURA = { id: 2, nombres: 'Laura', apellidos: 'Gómez', rol: 'Instructor' };
const montar = (usuario = LAURA) => renderConSesion(
  <Routes><Route path="/*" element={<AppLayout />}><Route path="dashboard" element={<h1>Inicio</h1>} /></Route></Routes>,
  { usuario, ruta: '/dashboard' },
);
const bloqueUsuario = () => screen.getByRole('button', { name: /Laura/ });

beforeEach(() => { localStorage.clear(); vi.clearAllMocks(); });

describe('foto de perfil', () => {
  it('should show the initials until a photo is chosen', () => {
    const { container } = montar();
    expect(container.querySelector('.sidebar-avatar')).toHaveTextContent('LG');
    expect(container.querySelector('.sidebar-avatar img')).toBeNull();
  });

  it('should choose a photo, preview it, save it for the user and show it instead of the initials', async () => {
    const user = userEvent.setup();
    procesarFoto.mockResolvedValue(FOTO);
    const { container } = montar();
    await user.click(bloqueUsuario());
    await user.click(screen.getByRole('button', { name: /Foto de perfil/ }));

    const dialogo = screen.getByRole('dialog', { name: 'Foto de perfil' });
    expect(within(dialogo).getByRole('button', { name: 'Guardar' })).toBeDisabled();
    fireEvent.change(within(dialogo).getByLabelText('Elegir imagen'), { target: { files: [new File(['x'], 'yo.png', { type: 'image/png' })] } });
    expect(await within(dialogo).findByAltText('Vista previa de tu foto')).toHaveAttribute('src', FOTO);
    await user.click(within(dialogo).getByRole('button', { name: 'Guardar' }));

    expect(screen.queryByRole('dialog', { name: 'Foto de perfil' })).not.toBeInTheDocument();
    expect(container.querySelector('.sidebar-avatar img')).toHaveAttribute('src', FOTO);
    expect(localStorage.getItem('sgp_foto_2')).toBe(FOTO);
  });

  it('should reject a file that is not an image without changing anything', async () => {
    const user = userEvent.setup();
    montar();
    await user.click(bloqueUsuario());
    await user.click(screen.getByRole('button', { name: /Foto de perfil/ }));
    const dialogo = screen.getByRole('dialog', { name: 'Foto de perfil' });

    fireEvent.change(within(dialogo).getByLabelText('Elegir imagen'), { target: { files: [new File(['x'], 'datos.pdf', { type: 'application/pdf' })] } });

    expect(await within(dialogo).findByRole('alert')).toHaveTextContent('PNG, JPG, WebP o GIF');
    expect(procesarFoto).not.toHaveBeenCalled();
    expect(within(dialogo).getByRole('button', { name: 'Guardar' })).toBeDisabled();
  });

  it('should remove the photo and go back to the initials', async () => {
    const user = userEvent.setup();
    localStorage.clear();
    const original = Storage.prototype.getItem;
    Storage.prototype.getItem = function (c) { return c === 'sgp_foto_2' ? FOTO : original.call(this, c); };
    let vista;
    try { vista = montar(); } finally { Storage.prototype.getItem = original; }
    expect(vista.container.querySelector('.sidebar-avatar img')).toHaveAttribute('src', FOTO);

    await user.click(bloqueUsuario());
    await user.click(screen.getByRole('button', { name: /Foto de perfil/ }));
    const dialogo = screen.getByRole('dialog', { name: 'Foto de perfil' });
    await user.click(within(dialogo).getByRole('button', { name: 'Quitar foto' }));
    await user.click(within(dialogo).getByRole('button', { name: 'Guardar' }));

    await waitFor(() => expect(vista.container.querySelector('.sidebar-avatar img')).toBeNull());
    expect(vista.container.querySelector('.sidebar-avatar')).toHaveTextContent('LG');
  });

  it('should not show a user the photo of another one', () => {
    const original = Storage.prototype.getItem;
    Storage.prototype.getItem = function (c) { return c === 'sgp_foto_99' ? FOTO : original.call(this, c); };
    let vista;
    try { vista = montar(); } finally { Storage.prototype.getItem = original; }
    expect(vista.container.querySelector('.sidebar-avatar img')).toBeNull();
  });
});
