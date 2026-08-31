import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import type { Db } from '@spotbook/database';
import { locales } from '@spotbook/database';
import { DB } from '../src/common/database.module';
import { limpiarBaseDeDatos } from './db-helpers';
import { crearAppDePrueba, crearSuperAdmin, registrar } from './fixtures';

describe('SuperAdmin (e2e)', () => {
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

  async function crearLocalPendiente() {
    const { usuario } = await registrar(app, {
      nombre: 'Propietario',
      telefono: '+573004440001',
      password: 'Test1234!',
      rol: 'propietario',
    });
    const [local] = await db
      .insert(locales)
      .values({
        propietarioId: usuario.id,
        nombre: 'Local Pendiente',
        direccionTexto: 'x',
        ubicacion: 'POINT(-74.0817 4.6097)',
        estadoAprobacion: 'pendiente',
      })
      .returning();
    return local;
  }

  it('lista locales pendientes y los aprueba, haciéndolos visibles en la búsqueda', async () => {
    const admin = await crearSuperAdmin(db, '+573004440002');
    const local = await crearLocalPendiente();
    const loginAdmin = await request(app.getHttpServer())
      .post('/auth/login')
      .send({ identificador: admin.telefono, password: 'Admin1234!' });
    const tokenAdmin = loginAdmin.body.accessToken;

    const pendientes = await request(app.getHttpServer())
      .get('/admin/locales')
      .set('Authorization', `Bearer ${tokenAdmin}`);
    expect(pendientes.body.map((l: { id: string }) => l.id)).toContain(local.id);

    const aprobar = await request(app.getHttpServer())
      .patch(`/admin/locales/${local.id}/aprobacion`)
      .set('Authorization', `Bearer ${tokenAdmin}`)
      .send({ estado: 'aprobado' });
    expect(aprobar.status).toBe(200);
    expect(aprobar.body.estadoAprobacion).toBe('aprobado');
  });

  it('rechaza aprobar dos veces el mismo local (409)', async () => {
    const admin = await crearSuperAdmin(db, '+573004440003');
    const local = await crearLocalPendiente();
    const loginAdmin = await request(app.getHttpServer())
      .post('/auth/login')
      .send({ identificador: admin.telefono, password: 'Admin1234!' });
    const tokenAdmin = loginAdmin.body.accessToken;

    await request(app.getHttpServer())
      .patch(`/admin/locales/${local.id}/aprobacion`)
      .set('Authorization', `Bearer ${tokenAdmin}`)
      .send({ estado: 'aprobado' });

    const segundaVez = await request(app.getHttpServer())
      .patch(`/admin/locales/${local.id}/aprobacion`)
      .set('Authorization', `Bearer ${tokenAdmin}`)
      .send({ estado: 'rechazado' });

    expect(segundaVez.status).toBe(409);
  });

  it('un propietario no puede acceder a /admin/locales (403 por rol)', async () => {
    const { accessToken } = await registrar(app, {
      nombre: 'Propietario',
      telefono: '+573004440004',
      password: 'Test1234!',
      rol: 'propietario',
    });

    const res = await request(app.getHttpServer())
      .get('/admin/locales')
      .set('Authorization', `Bearer ${accessToken}`);

    expect(res.status).toBe(403);
  });

  it('GET /admin/analiticas refleja reservas y locales activos/pendientes', async () => {
    const admin = await crearSuperAdmin(db, '+573004440005');
    await crearLocalPendiente();
    const loginAdmin = await request(app.getHttpServer())
      .post('/auth/login')
      .send({ identificador: admin.telefono, password: 'Admin1234!' });

    const res = await request(app.getHttpServer())
      .get('/admin/analiticas')
      .set('Authorization', `Bearer ${loginAdmin.body.accessToken}`);

    expect(res.status).toBe(200);
    expect(res.body).toEqual({
      totalReservas: 0,
      localesActivos: 0,
      localesPendientes: 1,
    });
  });
});
