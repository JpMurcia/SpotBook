import { Test } from '@nestjs/testing';
import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import * as argon2 from 'argon2';
import { canchas, locales, turnos, usuarios, type Db } from '@spotbook/database';
import type { TipoDeporte } from '@spotbook/shared-types';
import { AppModule } from '../src/app.module';

export async function crearAppDePrueba(): Promise<INestApplication> {
  const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();
  const app = moduleRef.createNestApplication();
  await app.init();
  return app;
}

interface RegistroInput {
  nombre: string;
  telefono: string;
  password: string;
  rol: 'jugador' | 'propietario';
  email?: string;
}

export async function registrar(app: INestApplication, input: RegistroInput) {
  const res = await request(app.getHttpServer()).post('/auth/register').send(input);
  if (res.status !== 201) {
    throw new Error(`registrar() falló: ${res.status} ${JSON.stringify(res.body)}`);
  }
  return res.body as { accessToken: string; refreshToken: string; usuario: { id: string } };
}

export async function crearSuperAdmin(
  db: Db,
  telefono = '+573000009999',
  password = 'Admin1234!',
) {
  const passwordHash = await argon2.hash(password);
  const [usuario] = await db
    .insert(usuarios)
    .values({ rol: 'superadmin', nombre: 'SuperAdmin Test', telefono, passwordHash })
    .returning();
  return usuario;
}

export function hoyBogota(): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Bogota' }).format(new Date());
}

/** Crea un local ya aprobado + una cancha + un turno disponible hoy, listos para reservar. A las
 * 23:59 para que no cuente como turno pasado al correr las pruebas a cualquier hora. */
export async function sembrarLocalAprobado(
  db: Db,
  propietarioId: string,
  opts?: { lat?: number; lng?: number; tipoDeporte?: TipoDeporte },
) {
  const lat = opts?.lat ?? 4.6097;
  const lng = opts?.lng ?? -74.0817;

  const [local] = await db
    .insert(locales)
    .values({
      propietarioId,
      nombre: 'Local Test',
      direccionTexto: 'Direccion Test 123',
      ubicacion: `POINT(${lng} ${lat})`,
      estadoAprobacion: 'aprobado',
    })
    .returning();

  const [cancha] = await db
    .insert(canchas)
    .values({
      localId: local.id,
      tipoDeporte: opts?.tipoDeporte ?? 'futbol_5',
      tarifaDiurna: '50000',
      tarifaNocturna: '70000',
    })
    .returning();

  const [turno] = await db
    .insert(turnos)
    .values({
      canchaId: cancha.id,
      fecha: hoyBogota(),
      horaInicio: '23:59',
      duracionMinutos: 60,
      estado: 'disponible',
    })
    .returning();

  return { local, cancha, turno };
}
