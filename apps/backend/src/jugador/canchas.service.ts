import { Inject, Injectable } from '@nestjs/common';
import { and, eq, ilike, or, sql } from 'drizzle-orm';
import { canchas, locales, type Db } from '@spotbook/database';
import type { BuscarCanchasQuery, CanchaConDistancia } from '@spotbook/shared-types';
import { canchaNombreSql } from '../common/nombre-cancha';
import { DB } from '../common/database.module';

@Injectable()
export class CanchasService {
  constructor(@Inject(DB) private readonly db: Db) {}

  async buscar(query: BuscarCanchasQuery): Promise<CanchaConDistancia[]> {
    const punto = sql`ST_SetSRID(ST_MakePoint(${query.lng}, ${query.lat}), 4326)::geography`;
    const distanciaMetros = sql<string>`ST_Distance(${locales.ubicacion}, ${punto})`;
    const localLat = sql<string>`ST_Y(${locales.ubicacion}::geometry)`;
    const localLng = sql<string>`ST_X(${locales.ubicacion}::geometry)`;

    const condiciones = [
      eq(locales.estadoAprobacion, 'aprobado' as const),
      sql`ST_DWithin(${locales.ubicacion}, ${punto}, ${query.radiusKm * 1000})`,
    ];
    if (query.deporte) {
      condiciones.push(eq(canchas.tipoDeporte, query.deporte));
    }
    if (query.q) {
      const texto = `%${query.q}%`;
      condiciones.push(or(ilike(locales.nombre, texto), ilike(locales.direccionTexto, texto))!);
    }

    const filas = await this.db
      .select({
        id: canchas.id,
        localId: canchas.localId,
        tipoDeporte: canchas.tipoDeporte,
        canchaNombre: canchaNombreSql,
        tarifaDiurna: canchas.tarifaDiurna,
        tarifaNocturna: canchas.tarifaNocturna,
        nombre: canchas.nombre,
        superficie: canchas.superficie,
        dimensiones: canchas.dimensiones,
        localNombre: locales.nombre,
        localDireccion: locales.direccionTexto,
        localLat,
        localLng,
        distanciaMetros,
      })
      .from(canchas)
      .innerJoin(locales, eq(canchas.localId, locales.id))
      .where(and(...condiciones))
      .orderBy(distanciaMetros);

    return filas.map((fila) => ({
      id: fila.id,
      localId: fila.localId,
      tipoDeporte: fila.tipoDeporte,
      canchaNombre: fila.canchaNombre,
      nombre: fila.nombre,
      superficie: fila.superficie,
      dimensiones: fila.dimensiones,
      tarifaDiurna: Number(fila.tarifaDiurna),
      tarifaNocturna: Number(fila.tarifaNocturna),
      local: {
        id: fila.localId,
        nombre: fila.localNombre,
        direccionTexto: fila.localDireccion,
        lat: Number(fila.localLat),
        lng: Number(fila.localLng),
      },
      distanciaKm: Number(fila.distanciaMetros) / 1000,
    }));
  }
}
