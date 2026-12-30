import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { canchas, type Db } from '@spotbook/database';
import { DB } from '../src/common/database.module';
import { limpiarBaseDeDatos } from './db-helpers';
import { crearAppDePrueba, crearSuperAdmin, registrar, sembrarLocalAprobado } from './fixtures';

describe('Catálogo de canchas (e2e) — 013', () => {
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
    const dueno = await registrar(app, {
      nombre: 'Dueño',
      telefono: '+573013000001',
      password: 'Test1234!',
      rol: 'propietario',
    });
    return { dueno, ...(await sembrarLocalAprobado(db, dueno.usuario.id)) };
  }

  const http = () => request(app.getHttpServer());
  const con = (token: string) => ({ Authorization: `Bearer ${token}` });
  const nombresDe = async (token: string, localId: string) => {
    const res = await http().get(`/locales/${localId}/canchas`).set(con(token));
    return res.body.map((c: { canchaNombre: string }) => c.canchaNombre);
  };

  it('sin nombre, la cancha se llama como su deporte y las repetidas se numeran', async () => {
    const e = await escenario();
    expect(await nombresDe(e.dueno.accessToken, e.local.id)).toEqual(['Fútbol 5']);

    await db.insert(canchas).values([
      { localId: e.local.id, tipoDeporte: 'futbol_5', tarifaDiurna: '1', tarifaNocturna: '1' },
      { localId: e.local.id, tipoDeporte: 'voleibol', tarifaDiurna: '1', tarifaNocturna: '1' },
    ]);

    expect((await nombresDe(e.dueno.accessToken, e.local.id)).sort()).toEqual([
      'Fútbol 5 · 1',
      'Fútbol 5 · 2',
      'Voleibol',
    ]);
  });

  it('el nombre, la superficie y las medidas llegan a la lista, el detalle y la búsqueda', async () => {
    const e = await escenario();
    const datos = { nombre: 'Sintética #2', superficie: 'sintetica', dimensiones: '40 x 20 m' };

    await http().patch(`/canchas/${e.cancha.id}`).set(con(e.dueno.accessToken)).send(datos);

    const lista = await http().get(`/locales/${e.local.id}/canchas`).set(con(e.dueno.accessToken));
    const detalle = await http().get(`/locales/${e.local.id}`);
    const busqueda = await http().get('/canchas/search?lat=4.6097&lng=-74.0817&radiusKm=5');
    for (const cancha of [lista.body[0], detalle.body.canchas[0], busqueda.body[0]]) {
      expect(cancha).toMatchObject({ ...datos, canchaNombre: 'Sintética #2' });
    }
  });

  it('dejar el nombre en blanco vuelve al nombre por deporte', async () => {
    const e = await escenario();
    const ruta = `/canchas/${e.cancha.id}`;
    await http().patch(ruta).set(con(e.dueno.accessToken)).send({ nombre: 'Central' });

    await http().patch(ruta).set(con(e.dueno.accessToken)).send({ nombre: '  ' });

    expect(await nombresDe(e.dueno.accessToken, e.local.id)).toEqual(['Fútbol 5']);
  });

  it('crea una cancha ya con nombre y rechaza una superficie desconocida (400)', async () => {
    const e = await escenario();
    const ruta = `/locales/${e.local.id}/canchas`;
    const base = { tipoDeporte: 'voleibol', tarifaDiurna: 1000, tarifaNocturna: 1000 };

    const mala = await http().post(ruta).set(con(e.dueno.accessToken)).send({ ...base, superficie: 'hielo' });
    const buena = await http()
      .post(ruta)
      .set(con(e.dueno.accessToken))
      .send({ ...base, nombre: 'Playa', superficie: 'arena' });

    expect(mala.status).toBe(400);
    expect(buena.body).toMatchObject({ nombre: 'Playa', superficie: 'arena', dimensiones: null });
  });

  it('el nombre aparece en WhatsApp, reservas y solicitudes', async () => {
    const e = await escenario();
    await http().patch(`/canchas/${e.cancha.id}`).set(con(e.dueno.accessToken)).send({ nombre: 'Central' });
    const jugador = await registrar(app, {
      nombre: 'Jugadora',
      telefono: '+573013000002',
      password: 'Test1234!',
      rol: 'jugador',
    });
    await crearSuperAdmin(db);
    const admin = await http()
      .post('/auth/login')
      .send({ identificador: '+573000009999', password: 'Admin1234!' });

    const reserva = await http().post('/reservas').set(con(jugador.accessToken)).send({ turnoId: e.turno.id });
    await http()
      .post(`/reservas/${reserva.body.reserva.id}/solicitudes-cancelacion`)
      .set(con(jugador.accessToken))
      .send({});

    expect(decodeURIComponent(reserva.body.whatsappLink)).toContain('Local Test - Central');
    const vistas = [
      http().get('/reservas/me').set(con(jugador.accessToken)),
      http().get('/propietario/reservas').set(con(e.dueno.accessToken)),
      http().get('/admin/reservas').set(con(admin.body.accessToken)),
      http().get('/solicitudes-cancelacion').set(con(e.dueno.accessToken)),
      http().get(`/admin/locales/${e.local.id}/canchas`).set(con(admin.body.accessToken)),
    ];
    for (const res of await Promise.all(vistas)) {
      expect(res.body[0].canchaNombre).toBe('Central');
    }
  });
});

describe('Pádel (e2e) — 013, historia 2', () => {
  let app: INestApplication;

  beforeAll(async () => {
    app = await crearAppDePrueba();
    await limpiarBaseDeDatos(app.get(DB));
  });
  afterAll(async () => {
    await app.close();
  });

  it('se puede crear una cancha de pádel y buscarla por deporte', async () => {
    const dueno = await registrar(app, {
      nombre: 'Dueño',
      telefono: '+573013000003',
      password: 'Test1234!',
      rol: 'propietario',
    });
    const { local } = await sembrarLocalAprobado(app.get(DB), dueno.usuario.id);
    const http = () => request(app.getHttpServer());

    const creada = await http()
      .post(`/locales/${local.id}/canchas`)
      .set({ Authorization: `Bearer ${dueno.accessToken}` })
      .send({ tipoDeporte: 'padel', tarifaDiurna: 1000, tarifaNocturna: 2000 });
    const busqueda = await http().get('/canchas/search?lat=4.6097&lng=-74.0817&radiusKm=5&deporte=padel');

    expect(creada.status).toBe(201);
    expect(creada.body.canchaNombre).toBe('Pádel');
    expect(busqueda.body.map((c: { canchaNombre: string }) => c.canchaNombre)).toEqual(['Pádel']);
  });
});
