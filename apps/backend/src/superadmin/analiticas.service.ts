import { Inject, Injectable } from '@nestjs/common';
import { eq, sql } from 'drizzle-orm';
import { locales, reservas, type Db } from '@spotbook/database';
import type { Analiticas } from '@spotbook/shared-types';
import { DB } from '../common/database.module';

@Injectable()
export class AnaliticasService {
  constructor(@Inject(DB) private readonly db: Db) {}

  async obtener(): Promise<Analiticas> {
    const [[reservasRow], [activosRow], [pendientesRow]] = await Promise.all([
      this.db
        .select({ total: sql<string>`count(*)` })
        .from(reservas)
        .where(eq(reservas.estado, 'confirmada')),
      this.db
        .select({ total: sql<string>`count(*)` })
        .from(locales)
        .where(eq(locales.estadoAprobacion, 'aprobado')),
      this.db
        .select({ total: sql<string>`count(*)` })
        .from(locales)
        .where(eq(locales.estadoAprobacion, 'pendiente')),
    ]);

    return {
      totalReservas: Number(reservasRow.total),
      localesActivos: Number(activosRow.total),
      localesPendientes: Number(pendientesRow.total),
    };
  }
}
