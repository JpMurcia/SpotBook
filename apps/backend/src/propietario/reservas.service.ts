import { ForbiddenException, Inject, Injectable } from '@nestjs/common';
import { and, eq } from 'drizzle-orm';
import { canchas, locales, reservas, turnos, usuarios, type Db } from '@spotbook/database';
import type { ReservaConContacto } from '@spotbook/shared-types';
import { canchaNombreSql } from '../common/nombre-cancha';
import { DB } from '../common/database.module';
import { LocalesService } from './locales.service';

@Injectable()
export class ReservasService {
  constructor(
    @Inject(DB) private readonly db: Db,
    private readonly localesService: LocalesService,
  ) {}

  /** Reservas de los locales del propietario autenticado, con el contacto del jugador que la
   * hizo — mismos datos que ya recibe hoy por WhatsApp al confirmarse (008, US6, research.md §3).
   * Si `localId` viene, valida que ese local sea del propietario (Principio IV). */
  async listarConContacto(propietarioId: string, localId?: string): Promise<ReservaConContacto[]> {
    if (localId) {
      await this.localesService.assertPropietario(localId, propietarioId);
    }

    const filas = await this.db
      .select({
        id: reservas.id,
        turnoId: reservas.turnoId,
        jugadorId: reservas.jugadorId,
        estado: reservas.estado,
        createdAt: reservas.createdAt,
        localId: locales.id,
        localNombre: locales.nombre,
        canchaId: canchas.id,
        tipoDeporte: canchas.tipoDeporte,
        canchaNombre: canchaNombreSql,
        fecha: turnos.fecha,
        horaInicio: turnos.horaInicio,
        jugadorNombre: usuarios.nombre,
        jugadorTelefono: usuarios.telefono,
      })
      .from(reservas)
      .innerJoin(turnos, eq(reservas.turnoId, turnos.id))
      .innerJoin(canchas, eq(turnos.canchaId, canchas.id))
      .innerJoin(locales, eq(canchas.localId, locales.id))
      .innerJoin(usuarios, eq(reservas.jugadorId, usuarios.id))
      .where(
        and(
          eq(locales.propietarioId, propietarioId),
          ...(localId ? [eq(locales.id, localId)] : []),
        ),
      )
      .orderBy(turnos.fecha, turnos.horaInicio);

    if (localId && filas.some((f) => f.localId !== localId)) {
      // No debería pasar dado el where de arriba; se deja como salvaguarda explícita del
      // aislamiento multi-tenant (Principio IV) en vez de confiar solo en el filtro SQL.
      throw new ForbiddenException('No tienes acceso a este local');
    }

    return filas.map((fila) => ({ ...fila, horaInicio: fila.horaInicio.slice(0, 5) }));
  }
}
