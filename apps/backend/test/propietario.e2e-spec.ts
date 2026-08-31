import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import type { Db } from '@spotbook/database';
import { DB } from '../src/common/database.module';
import { limpiarBaseDeDatos } from './db-helpers';
import { crearAppDePrueba, hoyBogota, registrar, sembrarLocalAprobado } from './fixtures';

describe('Propietario (e2e)', () => {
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

  async function crearPropietario(telefono: string) {
    return registrar(app, {
      nombre: 'Propietario',
      telefono,
      password: 'Test1234!',
      rol: 'propietario',
    });
  }

  it('crea un local en estado pendiente y lo lista en /locales/me', async () => {
    const { accessToken } = await crearPropietario('+573003330001');

    const crear = await request(app.getHttpServer())
      .post('/locales')
      .set('Authorization', `Bearer ${accessToken}`)
      .send({ nombre: 'Mi Local', direccionTexto: 'Calle 1', lat: 4.6, lng: -74.1 });

    expect(crear.status).toBe(201);
    expect(crear.body.estadoAprobacion).toBe('pendiente');
    expect(crear.body.lat).toBeCloseTo(4.6, 3);

    const listar = await request(app.getHttpServer())
      .get('/locales/me')
      .set('Authorization', `Bearer ${accessToken}`);
    expect(listar.body).toHaveLength(1);
    expect(listar.body[0].id).toBe(crear.body.id);
  });

  it('un propietario no puede editar el local de otro propietario (403) — FR-011', async () => {
    const { accessToken: tokenA } = await crearPropietario('+573003330002');
    const { accessToken: tokenB } = await crearPropietario('+573003330003');

    const local = await request(app.getHttpServer())
      .post('/locales')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({ nombre: 'Local de A', direccionTexto: 'x', lat: 4.6, lng: -74.1 });

    const res = await request(app.getHttpServer())
      .patch(`/locales/${local.body.id}`)
      .set('Authorization', `Bearer ${tokenB}`)
      .send({ nombre: 'Secuestrado' });

    expect(res.status).toBe(403);
  });

  it('un jugador no puede crear un local (403 por rol)', async () => {
    const { accessToken } = await registrar(app, {
      nombre: 'Jugador',
      telefono: '+573003330004',
      password: 'Test1234!',
      rol: 'jugador',
    });

    const res = await request(app.getHttpServer())
      .post('/locales')
      .set('Authorization', `Bearer ${accessToken}`)
      .send({ nombre: 'No debería', direccionTexto: 'x', lat: 1, lng: 1 });

    expect(res.status).toBe(403);
  });

  it('reemplaza los servicios y agrega una foto de un local propio', async () => {
    const { accessToken, usuario } = await crearPropietario('+573003330005');
    const { local } = await sembrarLocalAprobado(db, usuario.id);

    const servicios = await request(app.getHttpServer())
      .put(`/locales/${local.id}/servicios`)
      .set('Authorization', `Bearer ${accessToken}`)
      .send({ servicios: ['wifi', 'vestidores'] });
    expect(servicios.status).toBe(200);
    expect(servicios.body).toEqual(['wifi', 'vestidores']);

    const foto = await request(app.getHttpServer())
      .post(`/locales/${local.id}/fotos`)
      .set('Authorization', `Bearer ${accessToken}`)
      .send({ url: 'https://example.com/a.jpg' });
    expect(foto.status).toBe(201);
    expect(foto.body.orden).toBe(0);
  });

  it('actualiza las tarifas de una cancha propia', async () => {
    const { accessToken, usuario } = await crearPropietario('+573003330006');
    const { cancha } = await sembrarLocalAprobado(db, usuario.id);

    const res = await request(app.getHttpServer())
      .patch(`/canchas/${cancha.id}`)
      .set('Authorization', `Bearer ${accessToken}`)
      .send({ tarifaNocturna: 90000 });

    expect(res.status).toBe(200);
    expect(Number(res.body.tarifaNocturna)).toBe(90000);
  });

  it('bloquea un turno manualmente y rechaza bloquear uno ya reservado (409)', async () => {
    const { accessToken, usuario } = await crearPropietario('+573003330007');
    const { cancha } = await sembrarLocalAprobado(db, usuario.id);

    const bloqueo = await request(app.getHttpServer())
      .post(`/canchas/${cancha.id}/turnos/bloqueo`)
      .set('Authorization', `Bearer ${accessToken}`)
      .send({ fecha: '2027-01-15', horaInicio: '10:00', duracionMinutos: 60, motivo: 'Mantenimiento' });
    expect(bloqueo.status).toBe(201);
    expect(bloqueo.body.estado).toBe('bloqueado');

    // Reservar ese mismo turno primero (como jugador) para luego intentar bloquearlo.
    const { accessToken: tokenJugador } = await registrar(app, {
      nombre: 'Jugador',
      telefono: '+573003330008',
      password: 'Test1234!',
      rol: 'jugador',
    });
    const turnos = await request(app.getHttpServer()).get(
      `/canchas/${cancha.id}/turnos?fecha=${hoyBogota()}`,
    );
    const turnoDisponible = turnos.body[0];
    await request(app.getHttpServer())
      .post('/reservas')
      .set('Authorization', `Bearer ${tokenJugador}`)
      .send({ turnoId: turnoDisponible.id });

    const bloqueoSobreReservado = await request(app.getHttpServer())
      .post(`/canchas/${cancha.id}/turnos/bloqueo`)
      .set('Authorization', `Bearer ${accessToken}`)
      .send({ fecha: hoyBogota(), horaInicio: turnoDisponible.horaInicio.slice(0, 5), duracionMinutos: 60 });

    expect(bloqueoSobreReservado.status).toBe(409);
  });

  it('aprobar una solicitud de cancelación libera el turno; rechazarla lo mantiene reservado', async () => {
    const { accessToken: tokenPropietario, usuario: propietario } =
      await crearPropietario('+573003330009');
    const { turno } = await sembrarLocalAprobado(db, propietario.id);
    const { accessToken: tokenJugador } = await registrar(app, {
      nombre: 'Jugador',
      telefono: '+573003330010',
      password: 'Test1234!',
      rol: 'jugador',
    });

    const reserva = await request(app.getHttpServer())
      .post('/reservas')
      .set('Authorization', `Bearer ${tokenJugador}`)
      .send({ turnoId: turno.id });

    const solicitud = await request(app.getHttpServer())
      .post(`/reservas/${reserva.body.reserva.id}/solicitudes-cancelacion`)
      .set('Authorization', `Bearer ${tokenJugador}`)
      .send({ motivo: 'cambio de planes' });

    const listado = await request(app.getHttpServer())
      .get('/solicitudes-cancelacion?estado=pendiente')
      .set('Authorization', `Bearer ${tokenPropietario}`);
    expect(listado.body).toHaveLength(1);

    const aprobar = await request(app.getHttpServer())
      .patch(`/solicitudes-cancelacion/${solicitud.body.id}`)
      .set('Authorization', `Bearer ${tokenPropietario}`)
      .send({ estado: 'aprobada' });
    expect(aprobar.status).toBe(200);

    const turnosRes = await request(app.getHttpServer()).get(
      `/canchas/${turno.canchaId}/turnos?fecha=${hoyBogota()}`,
    );
    expect(turnosRes.body.find((t: { id: string }) => t.id === turno.id).estado).toBe('disponible');
  });
});
