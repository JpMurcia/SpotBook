import { Inject, Injectable } from '@nestjs/common';
import { eq } from 'drizzle-orm';
import { localServicios, servicios, type Db } from '@spotbook/database';
import type { ActualizarServiciosInput } from '@spotbook/shared-types';
import { DB } from '../common/database.module';
import { LocalesService } from './locales.service';

@Injectable()
export class ServiciosService {
  constructor(
    @Inject(DB) private readonly db: Db,
    private readonly localesService: LocalesService,
  ) {}

  async reemplazar(propietarioId: string, localId: string, input: ActualizarServiciosInput) {
    await this.localesService.assertPropietario(localId, propietarioId);

    return this.db.transaction(async (tx) => {
      await tx.delete(localServicios).where(eq(localServicios.localId, localId));

      for (const nombre of input.servicios) {
        let [servicio] = await tx.select().from(servicios).where(eq(servicios.nombre, nombre)).limit(1);
        if (!servicio) {
          [servicio] = await tx.insert(servicios).values({ nombre }).returning();
        }
        await tx.insert(localServicios).values({ localId, servicioId: servicio.id });
      }

      return input.servicios;
    });
  }
}
