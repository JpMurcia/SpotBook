import { Inject, Injectable } from '@nestjs/common';
import { eq, sql } from 'drizzle-orm';
import { canchas, locales, reservas, turnos, usuarios, type Db } from '@spotbook/database';
import { DB } from '../common/database.module';

@Injectable()
export class PropietariosService {
  constructor(@Inject(DB) private readonly db: Db) {}

  /** Todos los propietarios de la plataforma con conteos agregados — control central del
   * SuperAdmin sobre los distintos propietarios (a diferencia del panel Propietario, que solo
   * ve lo propio). */
  async listar() {
    const filas = await this.db
      .select({
        id: usuarios.id,
        rol: usuarios.rol,
        nombre: usuarios.nombre,
        telefono: usuarios.telefono,
        email: usuarios.email,
        createdAt: usuarios.createdAt,
        totalLocales: sql<string>`count(distinct ${locales.id})`,
        totalCanchas: sql<string>`count(distinct ${canchas.id})`,
        totalReservas: sql<string>`count(distinct ${reservas.id}) filter (where ${reservas.estado} = 'confirmada')`,
      })
      .from(usuarios)
      .leftJoin(locales, eq(locales.propietarioId, usuarios.id))
      .leftJoin(canchas, eq(canchas.localId, locales.id))
      .leftJoin(turnos, eq(turnos.canchaId, canchas.id))
      .leftJoin(reservas, eq(reservas.turnoId, turnos.id))
      .where(eq(usuarios.rol, 'propietario'))
      .groupBy(usuarios.id, usuarios.rol, usuarios.nombre, usuarios.telefono, usuarios.email, usuarios.createdAt)
      .orderBy(usuarios.createdAt);

    return filas.map((f) => ({
      ...f,
      totalLocales: Number(f.totalLocales),
      totalCanchas: Number(f.totalCanchas),
      totalReservas: Number(f.totalReservas),
    }));
  }
}
