import { Inject, Injectable } from '@nestjs/common';
import { eq, inArray } from 'drizzle-orm';
import { canchas, locales, reservas, turnos, usuarios, type Db } from '@spotbook/database';
import type { ReservaConPropietario } from '@spotbook/shared-types';
import { canchaNombreSql } from '../common/nombre-cancha';
import { DB } from '../common/database.module';

@Injectable()
export class ReservasService {
  constructor(@Inject(DB) private readonly db: Db) {}

  /** Reservas de todos los propietarios, con el contacto del jugador y el propietario dueño del
   * local — vista global del SuperAdmin (equivalente a `propietario/reservas`, sin aislar por
   * propietario, opcionalmente filtrable por uno). Resuelve jugador y propietario en una segunda
   * consulta (en vez de un doble join sobre `usuarios`) porque Drizzle no soporta alias de tabla
   * declarativos tan directo como un query builder con aliasing nativo. */
  async listar(propietarioId?: string): Promise<ReservaConPropietario[]> {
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
        propietarioId: locales.propietarioId,
      })
      .from(reservas)
      .innerJoin(turnos, eq(reservas.turnoId, turnos.id))
      .innerJoin(canchas, eq(turnos.canchaId, canchas.id))
      .innerJoin(locales, eq(canchas.localId, locales.id))
      .where(propietarioId ? eq(locales.propietarioId, propietarioId) : undefined)
      .orderBy(turnos.fecha, turnos.horaInicio);

    const usuarioIds = new Set<string>();
    filas.forEach((f) => {
      usuarioIds.add(f.jugadorId);
      usuarioIds.add(f.propietarioId);
    });
    const personas =
      usuarioIds.size > 0
        ? await this.db.select().from(usuarios).where(inArray(usuarios.id, Array.from(usuarioIds)))
        : [];
    const porId = new Map(personas.map((p) => [p.id, p]));

    return filas.map((fila) => ({
      ...fila,
      horaInicio: fila.horaInicio.slice(0, 5),
      jugadorNombre: porId.get(fila.jugadorId)?.nombre ?? '—',
      jugadorTelefono: porId.get(fila.jugadorId)?.telefono ?? '—',
      propietarioNombre: porId.get(fila.propietarioId)?.nombre ?? '—',
    }));
  }
}
