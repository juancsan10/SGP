import { beforeEach, describe, expect, it } from 'vitest';
import { agregarAlEquipo, crearProyecto, crearUsuario, hayBd, limpiarBd } from './bd.js';

// Incidencias abiertas del trimestre: tests de fallo esperado (it.fails).
// Hoy fallan a propósito; cuando se corrija la incidencia, Vitest avisará que "pasó" y
// habrá que cambiar it.fails por it.
describe.skipIf(!hayBd)('incidencias abiertas (BD)', () => {
  beforeEach(async () => {
    await limpiarBd();
  });

  it.fails('should reject the same apprentice twice in the same team (incidencia #46)', async () => {
    const instructor = await crearUsuario({ rol: 'Instructor' });
    const aprendiz = await crearUsuario({ rol: 'Aprendiz' });
    const proyecto = await crearProyecto({ id_instructor: instructor.id_usuario });
    await agregarAlEquipo(proyecto.id_proyecto, aprendiz.id_usuario);

    await expect(agregarAlEquipo(proyecto.id_proyecto, aprendiz.id_usuario)).rejects.toMatchObject({ code: 'ER_DUP_ENTRY' });
  });
});
