import { Inject, Injectable } from '@nestjs/common';
import { and, eq, sql } from 'drizzle-orm';
import { canchas, locales, notificacionesWhatsapp, reservas, turnos, type Db } from '@spotbook/database';
import type { PropietarioDashboard } from '@spotbook/shared-types';
import { DB } from '../common/database.module';

/** Fecha (YYYY-MM-DD) en America/Bogota, sin el desfase de toISOString() en UTC — mismo criterio que packages/database/src/seed.ts. */
function fechaBogota(offsetDias = 0): string {
  const ms = Date.now() + offsetDias * 24 * 60 * 60 * 1000;
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Bogota' }).format(new Date(ms));
}

@Injectable()
export class DashboardService {
  constructor(@Inject(DB) private readonly db: Db) {}

  async obtener(propietarioId: string): Promise<PropietarioDashboard> {
    const hoy = fechaBogota(0);
    const ayer = fechaBogota(-1);

    const [[reservasHoyRow], [reservasAyerRow], [turnosRow], [ingresosRow], notifRows] = await Promise.all([
      this.contarReservasConfirmadas(propietarioId, hoy),
      this.contarReservasConfirmadas(propietarioId, ayer),
      this.db
        .select({
          total: sql<string>`count(*)`,
          reservados: sql<string>`count(*) filter (where ${turnos.estado} = 'reservado')`,
        })
        .from(turnos)
        .innerJoin(canchas, eq(turnos.canchaId, canchas.id))
        .innerJoin(locales, eq(canchas.localId, locales.id))
        .where(and(eq(locales.propietarioId, propietarioId), eq(turnos.fecha, hoy))),
      this.db
        .select({
          total: sql<string>`coalesce(sum(case when ${turnos.horaInicio} >= '18:00' then ${canchas.tarifaNocturna} else ${canchas.tarifaDiurna} end), 0)`,
        })
        .from(reservas)
        .innerJoin(turnos, eq(reservas.turnoId, turnos.id))
        .innerJoin(canchas, eq(turnos.canchaId, canchas.id))
        .innerJoin(locales, eq(canchas.localId, locales.id))
        .where(
          and(
            eq(locales.propietarioId, propietarioId),
            eq(reservas.estado, 'confirmada'),
            eq(turnos.fecha, hoy),
          ),
        ),
      this.db
        .select({ estado: notificacionesWhatsapp.estado, total: sql<string>`count(*)` })
        .from(notificacionesWhatsapp)
        .where(eq(notificacionesWhatsapp.propietarioId, propietarioId))
        .groupBy(notificacionesWhatsapp.estado),
    ]);

    const notifPorEstado = Object.fromEntries(notifRows.map((fila) => [fila.estado, Number(fila.total)]));

    return {
      reservasHoy: Number(reservasHoyRow.total),
      reservasAyer: Number(reservasAyerRow.total),
      turnosReservadosHoy: Number(turnosRow.reservados),
      turnosTotalHoy: Number(turnosRow.total),
      ingresosEstimadosHoy: Number(ingresosRow.total),
      notificacionesEnviadas: notifPorEstado.enviado ?? 0,
      notificacionesFallidas: notifPorEstado.fallido ?? 0,
    };
  }

  private contarReservasConfirmadas(propietarioId: string, fecha: string) {
    return this.db
      .select({ total: sql<string>`count(*)` })
      .from(reservas)
      .innerJoin(turnos, eq(reservas.turnoId, turnos.id))
      .innerJoin(canchas, eq(turnos.canchaId, canchas.id))
      .innerJoin(locales, eq(canchas.localId, locales.id))
      .where(
        and(
          eq(locales.propietarioId, propietarioId),
          eq(reservas.estado, 'confirmada'),
          eq(turnos.fecha, fecha),
        ),
      );
  }
}
