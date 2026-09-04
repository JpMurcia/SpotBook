import { Inject, Injectable, NotFoundException } from '@nestjs/common';
import { eq } from 'drizzle-orm';
import { canchas, type Db } from '@spotbook/database';
import type { CrearCanchaInput } from '@spotbook/shared-types';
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
    return this.db.select().from(canchas).where(eq(canchas.localId, localId));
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
      })
      .returning();
    return cancha;
  }

  async actualizarTarifas(
    propietarioId: string,
    canchaId: string,
    input: { tarifaDiurna?: number; tarifaNocturna?: number },
  ) {
    const cancha = await this.obtenerYValidar(canchaId, propietarioId);
    const [actualizada] = await this.db
      .update(canchas)
      .set({
        ...(input.tarifaDiurna !== undefined ? { tarifaDiurna: String(input.tarifaDiurna) } : {}),
        ...(input.tarifaNocturna !== undefined
          ? { tarifaNocturna: String(input.tarifaNocturna) }
          : {}),
      })
      .where(eq(canchas.id, cancha.id))
      .returning();
    return actualizada;
  }

  /** Valida que la cancha exista y pertenezca (vía su local) a este propietario. */
  async obtenerYValidar(canchaId: string, propietarioId: string) {
    const [cancha] = await this.db.select().from(canchas).where(eq(canchas.id, canchaId)).limit(1);
    if (!cancha) throw new NotFoundException('Cancha no encontrada');
    await this.localesService.assertPropietario(cancha.localId, propietarioId);
    return cancha;
  }
}
