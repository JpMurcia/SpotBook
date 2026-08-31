import { Inject, Injectable } from '@nestjs/common';
import { desc, eq } from 'drizzle-orm';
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
