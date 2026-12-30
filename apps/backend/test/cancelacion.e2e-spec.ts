import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { eq } from 'drizzle-orm';
import { locales, turnos, type Db } from '@spotbook/database';
import { DB } from '../src/common/database.module';
import { limpiarBaseDeDatos } from './db-helpers';
import { crearAppDePrueba, registrar, sembrarLocalAprobado } from './fixtures';

describe('Integridad de reservas y cancelación (e2e) — 009', () => {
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
    const cuenta = (nombre: string, telefono: string, rol: 'jugador' | 'propietario') =>
      registrar(app, { nombre, telefono, password: 'Test1234!', rol });
    const propietario = await cuenta('Dueño', '+573009000001', 'propietario');
    const jugador = await cuenta('Jugadora Uno', '+573009000002', 'jugador');
    const otro = await cuenta('Jugador Dos', '+573009000003', 'jugador');
    const tercero = await cuenta('Jugador Tres', '+573009000004', 'jugador');
    const local = await sembrarLocalAprobado(db, propietario.usuario.id);
    return { propietario, jugador, otro, tercero, ...local };
  }

  const como = (token: string) => ({
    reservar: (turnoId: string) =>
      request(app.getHttpServer())
        .post('/reservas')
        .set('Authorization', `Bearer ${token}`)
        .send({ turnoId }),
    cancelar: (reservaId: string, motivo?: string) =>
      request(app.getHttpServer())
        .post(`/reservas/${reservaId}/solicitudes-cancelacion`)
        .set('Authorization', `Bearer ${token}`)
        .send({ motivo }),
    resolver: (id: string, estado: 'aprobada' | 'rechazada') =>
      request(app.getHttpServer())
        .patch(`/solicitudes-cancelacion/${id}`)
        .set('Authorization', `Bearer ${token}`)
        .send({ estado }),
    get: (ruta: string) =>
      request(app.getHttpServer()).get(ruta).set('Authorization', `Bearer ${token}`),
  });

  async function reservarYCancelar() {
    const e = await escenario();
    const reserva = await como(e.jugador.accessToken).reservar(e.turno.id);
    const solicitud = await como(e.jugador.accessToken).cancelar(reserva.body.reserva.id);
    await como(e.propietario.accessToken).resolver(solicitud.body.id, 'aprobada');
    return { ...e, reservaId: reserva.body.reserva.id as string };
  }

  it('un turno liberado por cancelación se puede volver a reservar', async () => {
    const e = await reservarYCancelar();

    const res = await como(e.otro.accessToken).reservar(e.turno.id);

    expect(res.status).toBe(201);
    const historial = await como(e.jugador.accessToken).get('/reservas/me');
    expect(historial.body).toHaveLength(1);
    expect(historial.body[0].estado).toBe('cancelada');
  });

  it('dos jugadores a la vez sobre el turno liberado: uno gana y el otro recibe 409', async () => {
    const e = await reservarYCancelar();

    const respuestas = await Promise.all([
      como(e.otro.accessToken).reservar(e.turno.id),
      como(e.tercero.accessToken).reservar(e.turno.id),
    ]);

    expect(respuestas.map((r) => r.status).sort()).toEqual([201, 409]);
  });

  it('no permite reservar en un local sin aprobar (404)', async () => {
    const e = await escenario();
    await db.update(locales).set({ estadoAprobacion: 'pendiente' }).where(eq(locales.id, e.local.id));

    const res = await como(e.jugador.accessToken).reservar(e.turno.id);

    expect(res.status).toBe(404);
  });

  it('no permite reservar un turno que ya pasó (409)', async () => {
    const e = await escenario();
    await db.update(turnos).set({ fecha: '2020-01-01' }).where(eq(turnos.id, e.turno.id));

    const res = await como(e.jugador.accessToken).reservar(e.turno.id);

    expect(res.status).toBe(409);
  });

  it('admite una sola solicitud pendiente por reserva (409), incluso en paralelo', async () => {
    const e = await escenario();
    const reserva = await como(e.jugador.accessToken).reservar(e.turno.id);

    const respuestas = await Promise.all([
      como(e.jugador.accessToken).cancelar(reserva.body.reserva.id),
      como(e.jugador.accessToken).cancelar(reserva.body.reserva.id),
    ]);

    expect(respuestas.map((r) => r.status).sort()).toEqual([201, 409]);
  });

  it('no permite pedir cancelar una reserva ya cancelada (409)', async () => {
    const e = await reservarYCancelar();

    const res = await como(e.jugador.accessToken).cancelar(e.reservaId);

    expect(res.status).toBe(409);
  });

  it('no permite pedir cancelar una reserva cuyo turno ya pasó (409)', async () => {
    const e = await escenario();
    const reserva = await como(e.jugador.accessToken).reservar(e.turno.id);
    await db.update(turnos).set({ fecha: '2020-01-01' }).where(eq(turnos.id, e.turno.id));

    const res = await como(e.jugador.accessToken).cancelar(reserva.body.reserva.id);

    expect(res.status).toBe(409);
  });

  it('una solicitud resuelta no se puede volver a resolver (409)', async () => {
    const e = await escenario();
    const reserva = await como(e.jugador.accessToken).reservar(e.turno.id);
    const solicitud = await como(e.jugador.accessToken).cancelar(reserva.body.reserva.id);
    await como(e.propietario.accessToken).resolver(solicitud.body.id, 'rechazada');

    const res = await como(e.propietario.accessToken).resolver(solicitud.body.id, 'aprobada');

    expect(res.status).toBe(409);
  });

  it('GET /reservas/me informa el estado de la solicitud de cancelación', async () => {
    const e = await escenario();
    const reserva = await como(e.jugador.accessToken).reservar(e.turno.id);
    const antes = await como(e.jugador.accessToken).get('/reservas/me');
    expect(antes.body[0].solicitudCancelacion).toBeNull();

    const solicitud = await como(e.jugador.accessToken).cancelar(reserva.body.reserva.id);
    await como(e.propietario.accessToken).resolver(solicitud.body.id, 'rechazada');
    await como(e.jugador.accessToken).cancelar(reserva.body.reserva.id);

    const despues = await como(e.jugador.accessToken).get('/reservas/me');
    expect(despues.body).toHaveLength(1);
    // Cuenta la solicitud más reciente, no la rechazada anterior.
    expect(despues.body[0].solicitudCancelacion).toBe('pendiente');
  });

  it('el propietario ve local, fecha, hora y jugador de cada solicitud', async () => {
    const e = await escenario();
    const reserva = await como(e.jugador.accessToken).reservar(e.turno.id);
    await como(e.jugador.accessToken).cancelar(reserva.body.reserva.id, 'Lluvia');

    const res = await como(e.propietario.accessToken).get(
      '/solicitudes-cancelacion?estado=pendiente',
    );

    expect(res.body[0]).toMatchObject({
      motivo: 'Lluvia',
      localNombre: 'Local Test',
      tipoDeporte: 'futbol_5',
      horaInicio: '23:59',
      jugadorNombre: 'Jugadora Uno',
    });
    expect(res.body[0].fecha).toBeTruthy();
  });
});
