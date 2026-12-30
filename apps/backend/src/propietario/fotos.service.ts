import { Inject, Injectable, NotFoundException } from '@nestjs/common';
import { and, desc, eq } from 'drizzle-orm';
import { fotosLocal, type Db } from '@spotbook/database';
import type { AgregarFotoInput } from '@spotbook/shared-types';
import { DB } from '../common/database.module';
import { LocalesService } from './locales.service';

@Injectable()
export class FotosService {
  constructor(
    @Inject(DB) private readonly db: Db,
    private readonly localesService: LocalesService,
  ) {}

  async listar(propietarioId: string, localId: string) {
    await this.localesService.assertPropietario(localId, propietarioId);
    return this.db
      .select({ id: fotosLocal.id, url: fotosLocal.url, orden: fotosLocal.orden })
      .from(fotosLocal)
      .where(eq(fotosLocal.localId, localId))
      .orderBy(fotosLocal.orden);
  }

  async eliminar(propietarioId: string, localId: string, fotoId: string) {
    await this.localesService.assertPropietario(localId, propietarioId);
    // La condición sobre el local impide borrar la foto de otro usando un local propio.
    const borradas = await this.db
      .delete(fotosLocal)
      .where(and(eq(fotosLocal.id, fotoId), eq(fotosLocal.localId, localId)))
      .returning({ id: fotosLocal.id });
    if (borradas.length === 0) throw new NotFoundException('Foto no encontrada');
  }

  async agregar(propietarioId: string, localId: string, input: AgregarFotoInput) {
    await this.localesService.assertPropietario(localId, propietarioId);

    const [ultima] = await this.db
      .select({ orden: fotosLocal.orden })
      .from(fotosLocal)
      .where(eq(fotosLocal.localId, localId))
      .orderBy(desc(fotosLocal.orden))
      .limit(1);

    const [foto] = await this.db
      .insert(fotosLocal)
      .values({ localId, url: input.url, orden: (ultima?.orden ?? -1) + 1 })
      .returning();
    return foto;
  }
}
