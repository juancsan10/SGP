import { describe, expect, it } from 'vitest';
import { parseConsulta, quitarFiltro, estadoDeUsuario, rolCanonico, compararAvance, filtrarProyectos } from '../src/utils/busquedaAvanzada.js';

describe('parseConsulta', () => {
  it('should split free text and filters', () => {
    const r = parseConsulta('ana rol:instructor estado:activo');
    expect(r.texto).toBe('ana');
    expect(r.valores).toEqual({ rol: 'instructor', estado: 'activo' });
  });

  it('should accept quoted values with spaces', () => {
    const r = parseConsulta('estado:"En Revisión" tienda');
    expect(r.valores.estado).toBe('En Revisión');
    expect(r.texto).toBe('tienda');
  });

  it('should keep unknown keys as plain text', () => {
    expect(parseConsulta('color:rojo').texto).toBe('color:rojo');
  });

  it('should list an unfinished filter without value', () => {
    const r = parseConsulta('rol:');
    expect(r.filtros).toHaveLength(1);
    expect(r.valores).toEqual({});
  });
});

describe('quitarFiltro', () => {
  it('should remove only that filter', () => {
    expect(quitarFiltro('ana rol:instructor estado:activo', 'rol:instructor')).toBe('ana estado:activo');
  });
});

describe('estado y rol', () => {
  it('should map user states', () => {
    expect(estadoDeUsuario('Activo')).toBe('true');
    expect(estadoDeUsuario('inactivo')).toBe('false');
    expect(estadoDeUsuario('finalizado')).toBeNull();
  });

  it('should accept a role prefix', () => {
    expect(rolCanonico('instr')).toBe('Instructor');
    expect(rolCanonico('admin')).toBe('Administrador');
    expect(rolCanonico('xx')).toBeNull();
  });
});

describe('compararAvance', () => {
  it.each([
    ['>50', 60, true], ['>50', 50, false], ['>=50', 50, true], ['<30', 10, true], ['<=30', 31, false], ['40', 40, true], ['>', 10, true],
  ])('should evaluate %s against %i', (filtro, avance, esperado) => {
    expect(compararAvance(filtro, avance)).toBe(esperado);
  });
});

describe('filtrarProyectos', () => {
  const P = [
    { id_proyecto: 1, nombre: 'Sistema de inventario', estado: 'En Revisión', instructor: 'Laura Gómez', porcentaje_avance: 78 },
    { id_proyecto: 2, nombre: 'Tienda virtual', estado: 'Activo', instructor: 'Luis Peña', porcentaje_avance: 20 },
  ];

  it('should combine text, state, instructor and progress', () => {
    expect(filtrarProyectos(P, parseConsulta('estado:revision instructor:laura avance:>50')).map((p) => p.id_proyecto)).toEqual([1]);
    expect(filtrarProyectos(P, parseConsulta('avance:<50')).map((p) => p.id_proyecto)).toEqual([2]);
    expect(filtrarProyectos(P, parseConsulta('TIENDA')).map((p) => p.id_proyecto)).toEqual([2]);
  });
});
