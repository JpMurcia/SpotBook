import { ForbiddenException, Inject, Injectable, NotFoundException } from '@nestjs/common';
import { eq, sql } from 'drizzle-orm';
import { locales, type Db } from '@spotbook/database';
import type { ActualizarLocalInput, CrearLocalInput } from '@spotbook/shared-types';
import { DB } from '../common/database.module';

const PROYECCION = {
  id: locales.id,
  propietarioId: locales.propietarioId,
  nombre: locales.nombre,
  direccionTexto: locales.direccionTexto,
  estadoAprobacion: locales.estadoAprobacion,
  createdAt: locales.createdAt,
  lat: sql<string>`ST_Y(${locales.ubicacion}::geometry)`,
  lng: sql<string>`ST_X(${locales.ubicacion}::geometry)`,
};

function normalizar(fila: Record<string, unknown>) {
  return { ...fila, lat: Number(fila.lat), lng: Number(fila.lng) };
}

@Injectable()
export class LocalesService {
  constructor(@Inject(DB) private readonly db: Db) {}

  async crear(propietarioId: string, input: CrearLocalInput) {
    const [local] = await this.db
      .insert(locales)
      .values({
        propietarioId,
        nombre: input.nombre,
        direccionTexto: input.direccionTexto,
        ubicacion: `POINT(${input.lng} ${input.lat})`,
        estadoAprobacion: 'pendiente',
      })
      .returning({ id: locales.id });
    return this.obtenerProyectado(local.id);
  }

  async misLocales(propietarioId: string) {
    const filas = await this.db
      .select(PROYECCION)
      .from(locales)
      .where(eq(locales.propietarioId, propietarioId));
    return filas.map(normalizar);
  }

  async actualizar(propietarioId: string, localId: string, input: ActualizarLocalInput) {
    await this.assertPropietario(localId, propietarioId);

    const { lat, lng, ...resto } = input;
    await this.db
      .update(locales)
      .set({
        ...resto,
        ...(lat !== undefined && lng !== undefined ? { ubicacion: `POINT(${lng} ${lat})` } : {}),
      })
      .where(eq(locales.id, localId));
    return this.obtenerProyectado(localId);
  }

  /** Lanza NotFound/Forbidden si el local no existe o no pertenece a este propietario (FR-011). */
  async assertPropietario(localId: string, propietarioId: string) {
    const [local] = await this.db.select().from(locales).where(eq(locales.id, localId)).limit(1);
    if (!local) throw new NotFoundException('Local no encontrado');
    if (local.propietarioId !== propietarioId) {
      throw new ForbiddenException('No tienes acceso a este local');
    }
    return local;
  }

  private async obtenerProyectado(localId: string) {
    const [local] = await this.db.select(PROYECCION).from(locales).where(eq(locales.id, localId)).limit(1);
    return normalizar(local);
  }
}
