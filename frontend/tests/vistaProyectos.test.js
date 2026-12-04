// =====================================================
// tests/vistaProyectos.test.js
// Utilidades de las formas de ver los proyectos.
// =====================================================
import { beforeEach, describe, expect, it } from 'vitest';
import {
  VISTA_POR_DEFECTO, ESTADOS_TABLERO, leerVista, guardarVista, tamanoPagina, agruparPorEstado, esVistaValida,
} from '../src/utils/vistaProyectos.js';

beforeEach(() => localStorage.clear());

describe('preferencia de vista', () => {
  it('should default to automatic cards when nothing is saved, the data is broken or there is no user', () => {
    expect(leerVista(3)).toEqual(VISTA_POR_DEFECTO);
    localStorage.setItem('sgp_vista_proyectos_3', 'no es json');
    expect(leerVista(3)).toEqual(VISTA_POR_DEFECTO);
    localStorage.setItem('sgp_vista_proyectos_3', JSON.stringify({ vista: 'cubo', columnas: 9 }));
    expect(leerVista(3)).toEqual(VISTA_POR_DEFECTO);
    expect(leerVista(undefined)).toEqual(VISTA_POR_DEFECTO);
  });

  it('should remember the view separately for each user', () => {
    guardarVista(1, { vista: 'tablero', columnas: 'auto' });
    guardarVista(2, { vista: 'tarjetas', columnas: 4 });

    expect(leerVista(1)).toEqual({ vista: 'tablero', columnas: 'auto' });
    expect(leerVista(2)).toEqual({ vista: 'tarjetas', columnas: 4 });
    expect(leerVista(3)).toEqual(VISTA_POR_DEFECTO);
  });

  it('should forget the choice when going back to the default or saving something invalid', () => {
    guardarVista(1, { vista: 'lista', columnas: 'auto' });
    guardarVista(1, VISTA_POR_DEFECTO);
    expect(localStorage.getItem('sgp_vista_proyectos_1')).toBeNull();

    guardarVista(1, { vista: 'lista', columnas: 'auto' });
    guardarVista(1, { vista: 'cubo', columnas: 2 });
    expect(localStorage.getItem('sgp_vista_proyectos_1')).toBeNull();
    expect(esVistaValida({ vista: 'cubo', columnas: 2 })).toBe(false);
  });
});

describe('tamanoPagina', () => {
  it.each([
    [{ vista: 'tarjetas', columnas: 'auto' }, 6],
    [{ vista: 'tarjetas', columnas: 2 }, 4],
    [{ vista: 'tarjetas', columnas: 3 }, 6],
    [{ vista: 'tarjetas', columnas: 4 }, 8],
    [{ vista: 'lista', columnas: 'auto' }, 10],
    [{ vista: 'tablero', columnas: 'auto' }, Infinity],
  ])('should give %j a page of %s', (vista, esperado) => {
    expect(tamanoPagina(vista)).toBe(esperado);
  });
});

describe('agruparPorEstado', () => {
  const P = (id, estado) => ({ id_proyecto: id, estado });

  it('should return the five states in flow order, with empty columns included', () => {
    const columnas = agruparPorEstado([P(1, 'Activo'), P(2, 'Finalizado'), P(3, 'Activo')]);

    expect(columnas.map((c) => c.estado)).toEqual(ESTADOS_TABLERO.map((e) => e.estado));
    expect(columnas.find((c) => c.estado === 'Activo').proyectos.map((p) => p.id_proyecto)).toEqual([1, 3]);
    expect(columnas.find((c) => c.estado === 'En Planificación').proyectos).toEqual([]);
  });

  it('should add an "Otros" column only when a project has an unknown state', () => {
    expect(agruparPorEstado([P(1, 'Activo')]).some((c) => c.estado === 'Otros')).toBe(false);

    const conOtros = agruparPorEstado([P(1, 'Activo'), P(2, 'Estado viejo')]);
    expect(conOtros.at(-1)).toMatchObject({ estado: 'Otros' });
    expect(conOtros.at(-1).proyectos.map((p) => p.id_proyecto)).toEqual([2]);
  });

  it('should not break with something that is not a list', () => {
    expect(agruparPorEstado(undefined)).toHaveLength(ESTADOS_TABLERO.length);
  });
});
