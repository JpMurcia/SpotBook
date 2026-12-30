import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import type { Db } from '@spotbook/database';
import { locales } from '@spotbook/database';
import { eq } from 'drizzle-orm';
import { DB } from '../src/common/database.module';
import { limpiarBaseDeDatos } from './db-helpers';
import { crearAppDePrueba, hoyBogota, registrar, sembrarLocalAprobado } from './fixtures';

describe('Jugador (e2e)', () => {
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

  async function crearPropietarioYLocal(opts?: Parameters<typeof sembrarLocalAprobado>[2]) {
    const { usuario } = await registrar(app, {
      nombre: 'Propietario Seed',
      telefono: '+573002220001',
      password: 'Test1234!',
      rol: 'propietario',
    });
    return sembrarLocalAprobado(db, usuario.id, opts);
  }

  it('GET /canchas/search encuentra una cancha aprobada dentro del radio y por deporte', async () => {
    await crearPropietarioYLocal({ tipoDeporte: 'futbol_5' });

    const res = await request(app.getHttpServer()).get(
      '/canchas/search?lat=4.6097&lng=-74.0817&radiusKm=5&deporte=futbol_5',
    );

    expect(res.status).toBe(200);
    expect(res.body).toHaveLength(1);
    expect(res.body[0].tipoDeporte).toBe('futbol_5');
    expect(res.body[0].local.lat).toBeCloseTo(4.6097, 3);
  });

  it('GET /canchas/search NO devuelve locales pendientes de aprobación', async () => {
    const { usuario } = await registrar(app, {
      nombre: 'Propietario Pendiente',
      telefono: '+573002220002',
      password: 'Test1234!',
      rol: 'propietario',
    });
    // Local sembrado manualmente en 'pendiente' (sembrarLocalAprobado siempre aprueba,
    // así que se inserta directo para simular el caso pendiente).
    await db.insert(locales).values({
      propietarioId: usuario.id,
      nombre: 'Local Pendiente',
      direccionTexto: 'x',
      ubicacion: 'POINT(-74.0817 4.6097)',
      estadoAprobacion: 'pendiente',
    });

    const res = await request(app.getHttpServer()).get(
      '/canchas/search?lat=4.6097&lng=-74.0817&radiusKm=5',
    );

    expect(res.status).toBe(200);
    expect(res.body).toHaveLength(0);
  });

  it('GET /canchas/search NO devuelve canchas fuera del radio', async () => {
    // ~1112 km al norte (10 grados de latitud) — muy fuera de cualquier radiusKm razonable.
    await crearPropietarioYLocal({ lat: 14.6097, lng: -74.0817 });

    const res = await request(app.getHttpServer()).get(
      '/canchas/search?lat=4.6097&lng=-74.0817&radiusKm=5',
    );

    expect(res.status).toBe(200);
    expect(res.body).toHaveLength(0);
  });

  it('flujo completo: reservar un turno genera un enlace de WhatsApp y bloquea el turno', async () => {
    const { turno } = await crearPropietarioYLocal();
    const { accessToken } = await registrar(app, {
      nombre: 'Jugador Reserva',
      telefono: '+573002220003',
      password: 'Test1234!',
      rol: 'jugador',
    });

    const res = await request(app.getHttpServer())
      .post('/reservas')
      .set('Authorization', `Bearer ${accessToken}`)
      .send({ turnoId: turno.id });

    expect(res.status).toBe(201);
    expect(res.body.reserva.estado).toBe('confirmada');
    expect(res.body.whatsappLink).toMatch(/^https:\/\/wa\.me\/\d+\?text=/);

    const turnosRes = await request(app.getHttpServer()).get(
      `/canchas/${turno.canchaId}/turnos?fecha=${hoyBogota()}`,
    );
    expect(turnosRes.body.find((t: { id: string }) => t.id === turno.id).estado).toBe('reservado');
  });

  it('impide reservar dos veces el mismo turno (409) — FR-004', async () => {
    const { turno } = await crearPropietarioYLocal();
    const { accessToken: token1 } = await registrar(app, {
      nombre: 'Jugador A',
      telefono: '+573002220004',
      password: 'Test1234!',
      rol: 'jugador',
    });
    const { accessToken: token2 } = await registrar(app, {
      nombre: 'Jugador B',
      telefono: '+573002220005',
      password: 'Test1234!',
      rol: 'jugador',
    });

    const primera = await request(app.getHttpServer())
      .post('/reservas')
      .set('Authorization', `Bearer ${token1}`)
      .send({ turnoId: turno.id });
    expect(primera.status).toBe(201);

    const segunda = await request(app.getHttpServer())
      .post('/reservas')
      .set('Authorization', `Bearer ${token2}`)
      .send({ turnoId: turno.id });
    expect(segunda.status).toBe(409);
  });

  it('un jugador no puede solicitar la cancelación de la reserva de otro jugador (403)', async () => {
    const { turno } = await crearPropietarioYLocal();
    const { accessToken: tokenDueno } = await registrar(app, {
      nombre: 'Dueño Reserva',
      telefono: '+573002220006',
      password: 'Test1234!',
      rol: 'jugador',
    });
    const { accessToken: tokenOtro } = await registrar(app, {
      nombre: 'Otro Jugador',
      telefono: '+573002220007',
      password: 'Test1234!',
      rol: 'jugador',
    });

    const reserva = await request(app.getHttpServer())
      .post('/reservas')
      .set('Authorization', `Bearer ${tokenDueno}`)
      .send({ turnoId: turno.id });

    const res = await request(app.getHttpServer())
      .post(`/reservas/${reserva.body.reserva.id}/solicitudes-cancelacion`)
      .set('Authorization', `Bearer ${tokenOtro}`)
      .send({ motivo: 'no es mía' });

    expect(res.status).toBe(403);
  });

  it('GET /locales/:id incluye la ubicación para "Cómo llegar" (011)', async () => {
    const { local } = await crearPropietarioYLocal();

    const res = await request(app.getHttpServer()).get(`/locales/${local.id}`);

    expect(res.body.lat).toBeCloseTo(4.6097, 4);
    expect(res.body.lng).toBeCloseTo(-74.0817, 4);
  });
});
