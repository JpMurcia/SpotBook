import { ConflictException, Inject, Injectable, NotFoundException } from '@nestjs/common';
import { eq, sql } from 'drizzle-orm';
import { locales, type Db } from '@spotbook/database';
import type { EstadoAprobacionLocal } from '@spotbook/shared-types';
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

  async listar(estado?: EstadoAprobacionLocal) {
    const filas = await this.db
      .select(PROYECCION)
      .from(locales)
      .where(eq(locales.estadoAprobacion, estado ?? 'pendiente'));
    return filas.map(normalizar);
  }

  async resolverAprobacion(localId: string, estado: 'aprobado' | 'rechazado') {
    const [local] = await this.db.select().from(locales).where(eq(locales.id, localId)).limit(1);
    if (!local) throw new NotFoundException('Local no encontrado');
    if (local.estadoAprobacion !== 'pendiente') {
      throw new ConflictException('Solo se pueden resolver locales en estado pendiente');
    }

    await this.db.update(locales).set({ estadoAprobacion: estado }).where(eq(locales.id, localId));

    const [actualizado] = await this.db
      .select(PROYECCION)
      .from(locales)
      .where(eq(locales.id, localId))
      .limit(1);
    return normalizar(actualizado);
  }
}
