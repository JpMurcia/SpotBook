import { ForbiddenException, Inject, Injectable, NotFoundException } from '@nestjs/common';
import { and, eq, gte, isNotNull, sql } from 'drizzle-orm';
import { locales, reservas, visitasEnlacePublico, type Db } from '@spotbook/database';
import type { ActualizarLocalInput, CrearLocalInput, MetricasEnlace } from '@spotbook/shared-types';
import { DB } from '../common/database.module';

const PROYECCION = {
  id: locales.id,
  propietarioId: locales.propietarioId,
  nombre: locales.nombre,
  direccionTexto: locales.direccionTexto,
  estadoAprobacion: locales.estadoAprobacion,
  createdAt: locales.createdAt,
  ciudad: locales.ciudad,
  whatsappDirecto: locales.whatsappDirecto,
  correoContacto: locales.correoContacto,
  instagram: locales.instagram,
  facebook: locales.facebook,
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

  /** Visitas al enlace público y reservas atribuidas en los últimos 30 días (FR-007 de 005-enlace-publico-qr). */
  async obtenerMetricasEnlace(propietarioId: string, localId: string): Promise<MetricasEnlace> {
    await this.assertPropietario(localId, propietarioId);
    const hace30Dias = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);

    const [[visitasRow], [reservasRow]] = await Promise.all([
      this.db
        .select({ total: sql<string>`count(*)` })
        .from(visitasEnlacePublico)
        .where(and(eq(visitasEnlacePublico.localId, localId), gte(visitasEnlacePublico.createdAt, hace30Dias))),
      this.db
        .select({ total: sql<string>`count(*)` })
        .from(reservas)
        .innerJoin(visitasEnlacePublico, eq(reservas.origenVisitaId, visitasEnlacePublico.id))
        .where(
          and(
            eq(visitasEnlacePublico.localId, localId),
            isNotNull(reservas.origenVisitaId),
            gte(reservas.createdAt, hace30Dias),
          ),
        ),
    ]);

    return {
      visitas30d: Number(visitasRow.total),
      reservasAtribuidas30d: Number(reservasRow.total),
    };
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
