import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import type { Db } from '@spotbook/database';
import { DB } from '../src/common/database.module';
import { limpiarBaseDeDatos } from './db-helpers';
import { crearAppDePrueba, registrar, sembrarLocalAprobado } from './fixtures';

describe('Gestión de un local ya creado (e2e) — 010', () => {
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

  async function escenario() {
    const cuenta = (nombre: string, telefono: string) =>
      registrar(app, { nombre, telefono, password: 'Test1234!', rol: 'propietario' });
    const dueno = await cuenta('Dueño', '+573010000001');
    const ajeno = await cuenta('Ajeno', '+573010000002');
    return { dueno, ajeno, ...(await sembrarLocalAprobado(db, dueno.usuario.id)) };
  }

  const como = (token: string) => {
    const con = (metodo: 'get' | 'post' | 'put' | 'patch' | 'delete', ruta: string) =>
      request(app.getHttpServer())[metodo](ruta).set('Authorization', `Bearer ${token}`);
    return {
      get: (ruta: string) => con('get', ruta),
      post: (ruta: string, body: object) => con('post', ruta).send(body),
      put: (ruta: string, body: object) => con('put', ruta).send(body),
      patch: (ruta: string, body: object) => con('patch', ruta).send(body),
      delete: (ruta: string) => con('delete', ruta),
    };
  };

  it('el dueño lee los servicios actuales de su local', async () => {
    const e = await escenario();
    const api = como(e.dueno.accessToken);
    await api.put(`/locales/${e.local.id}/servicios`, { servicios: ['wifi', 'parqueadero'] });

    const res = await api.get(`/locales/${e.local.id}/servicios`);

    expect(res.status).toBe(200);
    expect(res.body.sort()).toEqual(['parqueadero', 'wifi']);
  });

  it('un servicio repetido en la petición se guarda una sola vez', async () => {
    const e = await escenario();

    const res = await como(e.dueno.accessToken).put(`/locales/${e.local.id}/servicios`, {
      servicios: ['wifi', 'wifi'],
    });

    expect(res.status).toBe(200);
    expect(res.body).toEqual(['wifi']);
  });

  it('el dueño lista sus fotos en orden y puede eliminar una', async () => {
    const e = await escenario();
    const api = como(e.dueno.accessToken);
    const ruta = `/locales/${e.local.id}/fotos`;
    const primera = await api.post(ruta, { url: 'https://example.com/1.jpg' });
    await api.post(ruta, { url: 'https://example.com/2.jpg' });

    const borrado = await api.delete(`${ruta}/${primera.body.id}`);
    const res = await api.get(ruta);

    expect(borrado.status).toBe(204);
    expect(res.body.map((f: { url: string }) => f.url)).toEqual(['https://example.com/2.jpg']);
  });

  it('rechaza una foto cuya URL no es http(s) (400)', async () => {
    const e = await escenario();

    const res = await como(e.dueno.accessToken).post(`/locales/${e.local.id}/fotos`, {
      url: 'javascript:alert(1)',
    });

    expect(res.status).toBe(400);
  });

  it('otro propietario no puede leer ni borrar lo de un local ajeno (403)', async () => {
    const e = await escenario();
    const ruta = `/locales/${e.local.id}`;
    const foto = await como(e.dueno.accessToken).post(`${ruta}/fotos`, {
      url: 'https://example.com/1.jpg',
    });
    const intruso = como(e.ajeno.accessToken);

    expect((await intruso.get(`${ruta}/servicios`)).status).toBe(403);
    expect((await intruso.get(`${ruta}/fotos`)).status).toBe(403);
    expect((await intruso.delete(`${ruta}/fotos/${foto.body.id}`)).status).toBe(403);
  });

  it('no borra la foto de otro local aunque se pida desde un local propio (404)', async () => {
    const e = await escenario();
    const otro = await sembrarLocalAprobado(db, e.ajeno.usuario.id);
    const foto = await como(e.ajeno.accessToken).post(`/locales/${otro.local.id}/fotos`, {
      url: 'https://example.com/ajena.jpg',
    });

    const res = await como(e.dueno.accessToken).delete(
      `/locales/${e.local.id}/fotos/${foto.body.id}`,
    );

    expect(res.status).toBe(404);
  });

  it('rechaza tarifas en cero o negativas, al crear y al editar (400)', async () => {
    const e = await escenario();
    const api = como(e.dueno.accessToken);

    const alCrear = await api.post(`/locales/${e.local.id}/canchas`, {
      tipoDeporte: 'voleibol',
      tarifaDiurna: 0,
      tarifaNocturna: 70000,
    });
    const alEditar = await api.patch(`/canchas/${e.cancha.id}`, { tarifaNocturna: -1 });

    expect(alCrear.status).toBe(400);
    expect(alEditar.status).toBe(400);
  });

  it('la tarifa nueva se ve en el detalle público', async () => {
    const e = await escenario();
    await como(e.dueno.accessToken).patch(`/canchas/${e.cancha.id}`, { tarifaDiurna: 65000 });

    const res = await request(app.getHttpServer()).get(`/locales/${e.local.id}`);

    expect(Number(res.body.canchas[0].tarifaDiurna)).toBe(65000);
  });
});
