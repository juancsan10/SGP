// =====================================================
// tests/foto.test.js
// Foto de perfil: guardado por usuario, validación y recorte.
// =====================================================
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { leerFoto, guardarFoto, validarArchivoFoto, procesarFoto, LADO_FOTO } from '../src/utils/foto.js';

const FOTO = 'data:image/jpeg;base64,/9j/4AAQSkZJRgABAQ==';

beforeEach(() => localStorage.clear());
afterEach(() => vi.unstubAllGlobals());

describe('guardado por usuario', () => {
  it('should keep each user\'s photo apart and be empty by default', () => {
    expect(leerFoto(1)).toBeNull();
    expect(guardarFoto(1, FOTO)).toBe(true);
    expect(leerFoto(1)).toBe(FOTO);
    expect(leerFoto(2)).toBeNull();
    expect(leerFoto(undefined)).toBeNull();
  });

  it('should remove the photo when saving null', () => {
    guardarFoto(1, FOTO);
    expect(guardarFoto(1, null)).toBe(true);
    expect(localStorage.getItem('sgp_foto_1')).toBeNull();
  });

  it('should refuse anything that is not a small image data URL, and ignore tampered storage', () => {
    expect(guardarFoto(1, 'https://sitio.com/foto.png')).toBe(false);
    expect(guardarFoto(1, 'data:text/html;base64,PHNjcmlwdD4=')).toBe(false);
    localStorage.setItem('sgp_foto_1', 'javascript:alert(1)');
    expect(leerFoto(1)).toBeNull();
  });

  it('should report a failure when the browser has no space', () => {
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => { throw new Error('QuotaExceededError'); });
    expect(guardarFoto(1, FOTO)).toBe(false);
    vi.restoreAllMocks();
  });
});

describe('validarArchivoFoto', () => {
  const archivo = (tipo, tamano = 1000) => ({ type: tipo, size: tamano });
  it('should accept images and explain what is wrong otherwise', () => {
    expect(validarArchivoFoto(archivo('image/png'))).toBe('');
    expect(validarArchivoFoto(archivo('image/jpeg'))).toBe('');
    expect(validarArchivoFoto(archivo('application/pdf'))).toMatch(/imagen/);
    expect(validarArchivoFoto(archivo('image/svg+xml'))).toMatch(/imagen/); // el SVG puede traer scripts
    expect(validarArchivoFoto(archivo('image/png', 9 * 1024 * 1024))).toMatch(/8 MB/);
    expect(validarArchivoFoto(undefined)).toMatch(/Elige/);
  });
});

describe('procesarFoto', () => {
  function simular(ancho, alto) {
    const dibujos = [];
    class ImagenFalsa {
      set src(_v) { this.naturalWidth = ancho; this.naturalHeight = alto; setTimeout(() => this.onload()); }
    }
    vi.stubGlobal('Image', ImagenFalsa);
    URL.createObjectURL = vi.fn(() => 'blob:x');
    URL.revokeObjectURL = vi.fn();
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue({ fillRect: vi.fn(), drawImage: (...a) => dibujos.push(a), set fillStyle(_v) {} });
    vi.spyOn(HTMLCanvasElement.prototype, 'toDataURL').mockReturnValue(FOTO);
    return dibujos;
  }

  it('should crop the center into a square of the final size', async () => {
    const dibujos = simular(400, 200);
    const resultado = await procesarFoto({}, LADO_FOTO);

    expect(resultado).toBe(FOTO);
    // recorte centrado de 200x200 que empieza en x=100
    expect(dibujos[0].slice(1)).toEqual([100, 0, 200, 200, 0, 0, LADO_FOTO, LADO_FOTO]);
    expect(URL.revokeObjectURL).toHaveBeenCalled();
  });

  it('should fail when the file cannot be read', async () => {
    class ImagenRota { set src(_v) { setTimeout(() => this.onerror()); } }
    vi.stubGlobal('Image', ImagenRota);
    URL.createObjectURL = vi.fn(() => 'blob:x');
    URL.revokeObjectURL = vi.fn();
    await expect(procesarFoto({})).rejects.toThrow(/No se pudo leer/);
  });
});
