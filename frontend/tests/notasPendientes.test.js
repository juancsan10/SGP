// =====================================================
// tests/notasPendientes.test.js
// Datos de las notas y pendientes personales.
// =====================================================
import { beforeEach, describe, expect, it } from 'vitest';
import {
  NOTAS_VACIAS, MAX_PENDIENTES, MAX_TEXTO_PENDIENTE, leerNotas, guardarNotas,
  agregarPendiente, alternarPendiente, eliminarPendiente, limpiarHechos, ordenarPendientes, progreso,
  agregarNota, editarNota, alternarFijada, eliminarNota, ordenarNotas, contarPorHacer,
} from '../src/utils/notasPendientes.js';

beforeEach(() => localStorage.clear());

describe('guardado por usuario', () => {
  it('should start empty when nothing is saved, the data is broken or there is no user', () => {
    expect(leerNotas(1)).toEqual(NOTAS_VACIAS);
    localStorage.setItem('sgp_notas_1', '{no es json');
    expect(leerNotas(1)).toEqual(NOTAS_VACIAS);
    expect(leerNotas(undefined)).toEqual(NOTAS_VACIAS);
  });

  it('should keep the notes of each user apart', () => {
    guardarNotas(1, agregarPendiente(NOTAS_VACIAS, 'Revisar la ficha 3228970'));
    guardarNotas(2, agregarNota(NOTAS_VACIAS, 'Nota de otra persona'));

    expect(leerNotas(1).pendientes.map((p) => p.texto)).toEqual(['Revisar la ficha 3228970']);
    expect(leerNotas(1).notas).toEqual([]);
    expect(leerNotas(2).notas.map((n) => n.texto)).toEqual(['Nota de otra persona']);
    expect(leerNotas(3)).toEqual(NOTAS_VACIAS);
  });

  it('should drop invalid items and fix invalid colors when reading', () => {
    localStorage.setItem('sgp_notas_1', JSON.stringify({
      pendientes: [{ id: 'a', texto: 'ok', hecho: true, creado: 5 }, { id: 'b', texto: '   ' }, { texto: 'sin id' }, null],
      notas: [{ id: 'n', texto: 'nota', color: 'fucsia', fijada: 'sí' }],
    }));

    const datos = leerNotas(1);
    expect(datos.pendientes).toEqual([{ id: 'a', texto: 'ok', hecho: true, creado: 5 }]);
    expect(datos.notas[0]).toMatchObject({ color: 'amarillo', fijada: false });
  });

  it('should remove the key when everything has been deleted', () => {
    guardarNotas(1, agregarPendiente(NOTAS_VACIAS, 'algo'));
    guardarNotas(1, NOTAS_VACIAS);
    expect(localStorage.getItem('sgp_notas_1')).toBeNull();
  });
});

describe('pendientes', () => {
  it('should add trimmed and capped text, ignore empty text and respect the limit', () => {
    expect(agregarPendiente(NOTAS_VACIAS, '   ')).toBe(NOTAS_VACIAS);

    const largo = agregarPendiente(NOTAS_VACIAS, `  ${'x'.repeat(500)}  `);
    expect(largo.pendientes[0].texto).toHaveLength(MAX_TEXTO_PENDIENTE);

    let lleno = NOTAS_VACIAS;
    for (let i = 0; i < MAX_PENDIENTES + 5; i += 1) lleno = agregarPendiente(lleno, `p${i}`);
    expect(lleno.pendientes).toHaveLength(MAX_PENDIENTES);
  });

  it('should toggle, delete and clear the done ones without touching the original', () => {
    const base = agregarPendiente(agregarPendiente(NOTAS_VACIAS, 'uno'), 'dos');
    const [dos, uno] = base.pendientes;

    const hecho = alternarPendiente(base, uno.id);
    expect(base.pendientes.every((p) => !p.hecho)).toBe(true);
    expect(hecho.pendientes.find((p) => p.id === uno.id).hecho).toBe(true);
    expect(alternarPendiente(hecho, uno.id).pendientes.find((p) => p.id === uno.id).hecho).toBe(false);

    expect(limpiarHechos(hecho).pendientes.map((p) => p.id)).toEqual([dos.id]);
    expect(eliminarPendiente(base, dos.id).pendientes.map((p) => p.id)).toEqual([uno.id]);
  });

  it('should show pending ones first and the newest first, and count progress', () => {
    const lista = [
      { id: 'a', texto: 'a', hecho: true, creado: 3 },
      { id: 'b', texto: 'b', hecho: false, creado: 1 },
      { id: 'c', texto: 'c', hecho: false, creado: 2 },
      { id: 'd', texto: 'd', hecho: true, creado: 4 },
    ];
    expect(ordenarPendientes(lista).map((p) => p.id)).toEqual(['c', 'b', 'd', 'a']);
    expect(progreso(lista)).toEqual({ total: 4, hechos: 2, porHacer: 2, porcentaje: 50 });
    expect(progreso([])).toEqual({ total: 0, hechos: 0, porHacer: 0, porcentaje: 0 });
    expect(contarPorHacer({ pendientes: lista, notas: [] })).toBe(2);
  });
});

describe('notas', () => {
  it('should add a note with a valid color, falling back to yellow', () => {
    expect(agregarNota(NOTAS_VACIAS, 'hola', 'verde').notas[0]).toMatchObject({ texto: 'hola', color: 'verde', fijada: false });
    expect(agregarNota(NOTAS_VACIAS, 'hola', 'fucsia').notas[0].color).toBe('amarillo');
    expect(agregarNota(NOTAS_VACIAS, '  ')).toBe(NOTAS_VACIAS);
  });

  it('should edit text and color, keep the old text if the new one is empty, and ignore other notes', () => {
    const base = agregarNota(agregarNota(NOTAS_VACIAS, 'primera'), 'segunda');
    const [segunda, primera] = base.notas;

    const editada = editarNota(base, primera.id, { texto: 'primera editada', color: 'azul' });
    expect(editada.notas.find((n) => n.id === primera.id)).toMatchObject({ texto: 'primera editada', color: 'azul' });
    expect(editada.notas.find((n) => n.id === segunda.id).texto).toBe('segunda');
    expect(editarNota(base, primera.id, { texto: '   ' }).notas.find((n) => n.id === primera.id).texto).toBe('primera');
  });

  it('should pin, delete and show pinned notes first', () => {
    const notas = [
      { id: 'a', texto: 'a', color: 'gris', fijada: false, actualizado: 9 },
      { id: 'b', texto: 'b', color: 'gris', fijada: true, actualizado: 1 },
      { id: 'c', texto: 'c', color: 'gris', fijada: false, actualizado: 5 },
    ];
    expect(ordenarNotas(notas).map((n) => n.id)).toEqual(['b', 'a', 'c']);

    const datos = { pendientes: [], notas };
    expect(alternarFijada(datos, 'a').notas.find((n) => n.id === 'a').fijada).toBe(true);
    expect(eliminarNota(datos, 'b').notas.map((n) => n.id)).toEqual(['a', 'c']);
  });
});
