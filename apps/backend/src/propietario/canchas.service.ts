import { Inject, Injectable, NotFoundException } from '@nestjs/common';
import { eq } from 'drizzle-orm';
import { canchas, type Db } from '@spotbook/database';
import type { ActualizarCanchaInput, CrearCanchaInput } from '@spotbook/shared-types';
import { columnasCancha } from '../common/nombre-cancha';
import { DB } from '../common/database.module';
import { LocalesService } from './locales.service';

@Injectable()
export class CanchasService {
  constructor(
    @Inject(DB) private readonly db: Db,
    private readonly localesService: LocalesService,
  ) {}

  async listarPorLocal(propietarioId: string, localId: string) {
    await this.localesService.assertPropietario(localId, propietarioId);
    return this.db
      .select(columnasCancha)
      .from(canchas)
      .where(eq(canchas.localId, localId))
      .orderBy(canchas.createdAt, canchas.id);
  }

  async crear(propietarioId: string, localId: string, input: CrearCanchaInput) {
    await this.localesService.assertPropietario(localId, propietarioId);
    const [cancha] = await this.db
      .insert(canchas)
      .values({
        localId,
        tipoDeporte: input.tipoDeporte,
        tarifaDiurna: String(input.tarifaDiurna),
        tarifaNocturna: String(input.tarifaNocturna),
        nombre: input.nombre,
        superficie: input.superficie,
        dimensiones: input.dimensiones,
      })
      .returning({ id: canchas.id });
    return this.conNombre(cancha.id);
  }

  async actualizar(
    propietarioId: string,
    canchaId: string,
    input: ActualizarCanchaInput,
  ) {
    const cancha = await this.obtenerYValidar(canchaId, propietarioId);
    await this.db
      .update(canchas)
      .set({
        ...(input.tarifaDiurna !== undefined ? { tarifaDiurna: String(input.tarifaDiurna) } : {}),
        ...(input.tarifaNocturna !== undefined
          ? { tarifaNocturna: String(input.tarifaNocturna) }
          : {}),
        // `undefined` deja la columna como está; `null` la borra.
        nombre: input.nombre,
        superficie: input.superficie,
        dimensiones: input.dimensiones,
      })
      .where(eq(canchas.id, cancha.id));
    return this.conNombre(cancha.id);
  }

  private async conNombre(id: string) {
    const [cancha] = await this.db.select(columnasCancha).from(canchas).where(eq(canchas.id, id));
    return cancha;
  }

  /** Valida que la cancha exista y pertenezca (vía su local) a este propietario. */
  async obtenerYValidar(canchaId: string, propietarioId: string) {
    const [cancha] = await this.db.select().from(canchas).where(eq(canchas.id, canchaId)).limit(1);
    if (!cancha) throw new NotFoundException('Cancha no encontrada');
    await this.localesService.assertPropietario(cancha.localId, propietarioId);
    return cancha;
  }
}
