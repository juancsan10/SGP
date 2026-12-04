// =====================================================
// tests/paletas.test.js
// Utilidades de paletas: guardado por usuario, valores inválidos,
// y que cada paleta tenga su bloque de CSS y buen contraste.
// =====================================================
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { beforeEach, describe, expect, it } from 'vitest';
import { PALETAS, PALETA_POR_DEFECTO, esPaletaValida, leerPaleta, guardarPaleta } from '../src/utils/paletas.js';

beforeEach(() => localStorage.clear());

function luminancia(hex) {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
    .map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
const contraste = (a, b) => {
  const [x, y] = [luminancia(a), luminancia(b)].sort((m, n) => n - m);
  return (x + 0.05) / (y + 0.05);
};

describe('paletas', () => {
  it('should start with the role palette and have unique ids', () => {
    expect(PALETAS[0].id).toBe(PALETA_POR_DEFECTO);
    expect(new Set(PALETAS.map((p) => p.id)).size).toBe(PALETAS.length);
  });

  it('should return the default when nothing is saved, the id is unknown or there is no user', () => {
    expect(leerPaleta(7)).toBe('rol');
    localStorage.setItem('sgp_paleta_7', 'inventada');
    expect(leerPaleta(7)).toBe('rol');
    expect(leerPaleta(undefined)).toBe('rol');
    expect(esPaletaValida('oceano')).toBe(true);
    expect(esPaletaValida('inventada')).toBe(false);
  });

  it('should remember the palette separately for each user', () => {
    guardarPaleta(1, 'oceano');
    guardarPaleta(2, 'rosa');

    expect(leerPaleta(1)).toBe('oceano');
    expect(leerPaleta(2)).toBe('rosa');
    expect(leerPaleta(3)).toBe('rol');
  });

  it('should forget the choice when going back to the role palette or saving something invalid', () => {
    guardarPaleta(1, 'oceano');
    guardarPaleta(1, 'rol');
    expect(localStorage.getItem('sgp_paleta_1')).toBeNull();

    guardarPaleta(1, 'violeta');
    guardarPaleta(1, 'inventada');
    expect(localStorage.getItem('sgp_paleta_1')).toBeNull();
  });

  it('should not break when the storage is not available', () => {
    const original = Storage.prototype.getItem;
    Storage.prototype.getItem = () => { throw new Error('bloqueado'); };
    try {
      expect(leerPaleta(1)).toBe('rol');
    } finally {
      Storage.prototype.getItem = original;
    }
  });

  it.each(PALETAS.filter((p) => p.primario).map((p) => [p.id, p]))('should have its CSS block and readable white text on "%s"', (id, paleta) => {
    const css = readFileSync(resolve(process.cwd(), 'src/index.css'), 'utf8');
    expect(css).toContain(`.app-layout[data-paleta="${id}"]`);
    expect(css).toContain(`--role-primary:${paleta.primario}`);
    expect(contraste(paleta.primario, '#ffffff')).toBeGreaterThanOrEqual(4.5);
  });
});
