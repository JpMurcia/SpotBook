import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import type { Db } from '@spotbook/database';
import { DB } from '../src/common/database.module';
import { limpiarBaseDeDatos } from './db-helpers';
import { crearAppDePrueba, registrar } from './fixtures';

describe('Auth (e2e)', () => {
  let app: INestApplication;
  let db: Db;

  beforeAll(async () => {
    app = await crearAppDePrueba();
    db = app.get(DB);
  });

  afterAll(async () => {
    await app.close();
  });

  beforeEach(async () => {
    await limpiarBaseDeDatos(db);
  });

  it('registra un jugador y devuelve tokens', async () => {
    const res = await request(app.getHttpServer()).post('/auth/register').send({
      nombre: 'Jugador Uno',
      telefono: '+573001110001',
      password: 'Test1234!',
      rol: 'jugador',
    });

    expect(res.status).toBe(201);
    expect(res.body.usuario.rol).toBe('jugador');
    expect(res.body.accessToken).toEqual(expect.any(String));
    expect(res.body.refreshToken).toEqual(expect.any(String));
  });

  it('rechaza el registro con un teléfono ya usado (409)', async () => {
    await registrar(app, {
      nombre: 'Original',
      telefono: '+573001110002',
      password: 'Test1234!',
      rol: 'jugador',
    });

    const res = await request(app.getHttpServer()).post('/auth/register').send({
      nombre: 'Duplicado',
      telefono: '+573001110002',
      password: 'Test1234!',
      rol: 'propietario',
    });

    expect(res.status).toBe(409);
  });

  it('hace login con teléfono y contraseña correctos (200, no 201)', async () => {
    await registrar(app, {
      nombre: 'Jugador Login',
      telefono: '+573001110003',
      password: 'Test1234!',
      rol: 'jugador',
    });

    const res = await request(app.getHttpServer())
      .post('/auth/login')
      .send({ identificador: '+573001110003', password: 'Test1234!' });

    expect(res.status).toBe(200);
    expect(res.body.accessToken).toEqual(expect.any(String));
  });

  it('rechaza login con contraseña incorrecta (401)', async () => {
    await registrar(app, {
      nombre: 'Jugador Malo',
      telefono: '+573001110004',
      password: 'Test1234!',
      rol: 'jugador',
    });

    const res = await request(app.getHttpServer())
      .post('/auth/login')
      .send({ identificador: '+573001110004', password: 'incorrecta' });

    expect(res.status).toBe(401);
  });

  it('renueva el access token con un refresh token válido', async () => {
    const { refreshToken } = await registrar(app, {
      nombre: 'Jugador Refresh',
      telefono: '+573001110005',
      password: 'Test1234!',
      rol: 'jugador',
    });

    const res = await request(app.getHttpServer()).post('/auth/refresh').send({ refreshToken });

    expect(res.status).toBe(201);
    expect(res.body.accessToken).toEqual(expect.any(String));
  });

  it('rechaza rutas protegidas sin token (401)', async () => {
    const res = await request(app.getHttpServer()).get('/reservas/me');
    expect(res.status).toBe(401);
  });
});
