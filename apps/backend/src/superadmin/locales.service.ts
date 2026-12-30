import { ConflictException, Inject, Injectable, NotFoundException } from '@nestjs/common';
import { and, eq, sql } from 'drizzle-orm';
import { canchas, locales, usuarios, type Db } from '@spotbook/database';
import type { EstadoAprobacionLocal } from '@spotbook/shared-types';
import { DB } from '../common/database.module';
import { columnasCancha } from '../common/nombre-cancha';

const PROYECCION = {
  id: locales.id,
  propietarioId: locales.propietarioId,
  propietarioNombre: usuarios.nombre,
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

  /** Locales de cualquier propietario, opcionalmente filtrados por estado y/o propietario — a
   * diferencia del panel Propietario, que solo ve lo propio. Sin `estado`, trae todos (no solo
   * los pendientes), para que el SuperAdmin pueda auditar la plataforma completa. */
  async listar(estado?: EstadoAprobacionLocal, propietarioId?: string) {
    const filas = await this.db
      .select(PROYECCION)
      .from(locales)
      .innerJoin(usuarios, eq(locales.propietarioId, usuarios.id))
      .where(
        and(
          estado ? eq(locales.estadoAprobacion, estado) : undefined,
          propietarioId ? eq(locales.propietarioId, propietarioId) : undefined,
        ),
      )
      .orderBy(locales.createdAt);
    return filas.map(normalizar);
  }

  /** Canchas de un local de cualquier propietario — equivalente admin de
   * `GET /locales/:id/canchas` del propietario, sin el chequeo de dueño. */
  async canchasDeLocal(localId: string) {
    const [local] = await this.db.select().from(locales).where(eq(locales.id, localId)).limit(1);
    if (!local) throw new NotFoundException('Local no encontrado');
    return this.db
      .select(columnasCancha)
      .from(canchas)
      .where(eq(canchas.localId, localId))
      .orderBy(canchas.createdAt, canchas.id);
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
      .innerJoin(usuarios, eq(locales.propietarioId, usuarios.id))
      .where(eq(locales.id, localId))
      .limit(1);
    return normalizar(actualizado);
  }
}
