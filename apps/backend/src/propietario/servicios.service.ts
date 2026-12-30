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

  async listar(propietarioId: string, localId: string) {
    await this.localesService.assertPropietario(localId, propietarioId);
    const filas = await this.db
      .select({ nombre: servicios.nombre })
      .from(localServicios)
      .innerJoin(servicios, eq(localServicios.servicioId, servicios.id))
      .where(eq(localServicios.localId, localId));
    return filas.map((f) => f.nombre);
  }

  async reemplazar(propietarioId: string, localId: string, input: ActualizarServiciosInput) {
    await this.localesService.assertPropietario(localId, propietarioId);

    return this.db.transaction(async (tx) => {
      await tx.delete(localServicios).where(eq(localServicios.localId, localId));

      const unicos = [...new Set(input.servicios)];
      for (const nombre of unicos) {
        let [servicio] = await tx.select().from(servicios).where(eq(servicios.nombre, nombre)).limit(1);
        if (!servicio) {
          [servicio] = await tx.insert(servicios).values({ nombre }).returning();
        }
        await tx.insert(localServicios).values({ localId, servicioId: servicio.id });
      }

      return unicos;
    });
  }
}
