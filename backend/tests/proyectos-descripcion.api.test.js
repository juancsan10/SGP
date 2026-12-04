import { createRequire } from 'node:module';
import jwt from 'jsonwebtoken';
import request from 'supertest';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';

const require = createRequire(import.meta.url);
const db = require('../src/config/db');
const app = require('../src/app');

const SECRETO = 'secreto_solo_para_tests_de_api_32chars';
const ADMIN = { id: 1, rol: 'Administrador' };
const INSTRUCTOR = { id: 2, rol: 'Instructor' };
const APRENDIZ = { id: 7, rol: 'Aprendiz' };
const tokenDe = (u) => `Bearer ${jwt.sign(u, SECRETO, { expiresIn: '1h' })}`;
const url = '/api/v1/proyectos/5/descripcion';

beforeAll(() => { process.env.JWT_SECRET = SECRETO; });
afterEach(() => { vi.restoreAllMocks(); });

describe('PUT /api/v1/proyectos/:id/descripcion', () => {
  it('should let the apprentice with the "Líder del proyecto" role save the description', async () => {
    const query = vi.spyOn(db, 'query')
      .mockResolvedValueOnce([[{ id_equipo: 3 }]]) // es líder del proyecto
      .mockResolvedValueOnce([{ affectedRows: 1 }]) // UPDATE
      .mockResolvedValueOnce([{}]); // historial

    const res = await request(app).put(url).set('Authorization', tokenDe(APRENDIZ)).send({ descripcion: '  Plataforma para seguir proyectos  ' });

    expect(res.status).toBe(200);
    expect(res.body).toEqual({ success: true, message: 'Descripción actualizada', data: { descripcion: 'Plataforma para seguir proyectos' } });
    // la comprobación del rol usa el proyecto de la URL y al propio aprendiz
    expect(query.mock.calls[0][1]).toEqual(['5', 7, 'líder del proyecto']);
    expect(query.mock.calls[1][0]).toMatch(/UPDATE proyectos SET descripcion = \? WHERE id_proyecto = \?/);
    expect(query.mock.calls[1][1]).toEqual(['Plataforma para seguir proyectos', '5']);
  });

  it('should refuse an apprentice of the team who is not the leader', async () => {
    const query = vi.spyOn(db, 'query').mockResolvedValueOnce([[]]);

    const res = await request(app).put(url).set('Authorization', tokenDe(APRENDIZ)).send({ descripcion: 'Intento' });

    expect(res.status).toBe(403);
    expect(res.body.message).toMatch(/líder del proyecto/);
    expect(query).toHaveBeenCalledTimes(1); // no llegó a hacer el UPDATE
  });

  it('should let the responsible instructor and the administrator save it', async () => {
    vi.spyOn(db, 'query')
      .mockResolvedValueOnce([[{ id_proyecto: 5 }]]) // es su proyecto
      .mockResolvedValueOnce([{ affectedRows: 1 }]).mockResolvedValueOnce([{}])
      .mockResolvedValueOnce([{ affectedRows: 1 }]).mockResolvedValueOnce([{}]); // admin: sin comprobación previa

    const comoInstructor = await request(app).put(url).set('Authorization', tokenDe(INSTRUCTOR)).send({ descripcion: 'Texto' });
    const comoAdmin = await request(app).put(url).set('Authorization', tokenDe(ADMIN)).send({ descripcion: 'Texto' });

    expect(comoInstructor.status).toBe(200);
    expect(comoAdmin.status).toBe(200);
  });

  it('should refuse an instructor who is not responsible for the project', async () => {
    vi.spyOn(db, 'query').mockResolvedValueOnce([[]]);
    const res = await request(app).put(url).set('Authorization', tokenDe(INSTRUCTOR)).send({ descripcion: 'Texto' });
    expect(res.status).toBe(403);
  });

  it('should reject an empty or too long description before touching the database', async () => {
    const query = vi.spyOn(db, 'query').mockResolvedValue([[{ id_equipo: 3 }]]);
    const vacia = await request(app).put(url).set('Authorization', tokenDe(ADMIN)).send({ descripcion: '   ' });
    const larga = await request(app).put(url).set('Authorization', tokenDe(ADMIN)).send({ descripcion: 'x'.repeat(5001) });
    const sinCampo = await request(app).put(url).set('Authorization', tokenDe(ADMIN)).send({});

    expect([vacia.status, larga.status, sinCampo.status]).toEqual([400, 400, 400]);
    expect(vacia.body.errors).toEqual(expect.arrayContaining([expect.objectContaining({ campo: 'descripcion' })]));
    expect(query).not.toHaveBeenCalled();
  });

  it('should answer 404 when the project does not exist and 401 without a token', async () => {
    vi.spyOn(db, 'query').mockResolvedValueOnce([{ affectedRows: 0 }]);
    const noExiste = await request(app).put(url).set('Authorization', tokenDe(ADMIN)).send({ descripcion: 'Texto' });
    const sinToken = await request(app).put(url).send({ descripcion: 'Texto' });

    expect(noExiste.status).toBe(404);
    expect(sinToken.status).toBe(401);
  });

  it('should not open the general PUT /proyectos/:id to the apprentice leader', async () => {
    vi.spyOn(db, 'query');
    const res = await request(app).put('/api/v1/proyectos/5').set('Authorization', tokenDe(APRENDIZ)).send({ estado: 'Finalizado' });
    expect(res.status).toBe(403);
  });
});
