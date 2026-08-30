import { Inject, Injectable, NotFoundException } from '@nestjs/common';
import { eq } from 'drizzle-orm';
import { canchas, fotosLocal, localServicios, locales, servicios, type Db } from '@spotbook/database';
import { DB } from '../common/database.module';

@Injectable()
export class LocalesService {
  constructor(@Inject(DB) private readonly db: Db) {}

  async obtenerDetalle(id: string) {
    const [local] = await this.db.select().from(locales).where(eq(locales.id, id)).limit(1);
    if (!local || local.estadoAprobacion !== 'aprobado') {
      throw new NotFoundException('Local no encontrado');
    }

    const [fotos, serviciosLocal, canchasLocal] = await Promise.all([
      this.db.select().from(fotosLocal).where(eq(fotosLocal.localId, id)),
      this.db
        .select({ nombre: servicios.nombre })
        .from(localServicios)
        .innerJoin(servicios, eq(localServicios.servicioId, servicios.id))
        .where(eq(localServicios.localId, id)),
      this.db.select().from(canchas).where(eq(canchas.localId, id)),
    ]);

    return {
      id: local.id,
      nombre: local.nombre,
      direccionTexto: local.direccionTexto,
      fotos,
      servicios: serviciosLocal.map((s) => s.nombre),
      canchas: canchasLocal,
    };
  }
}
