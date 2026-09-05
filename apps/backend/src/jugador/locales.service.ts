import { Inject, Injectable, NotFoundException } from '@nestjs/common';
import { eq } from 'drizzle-orm';
import {
  canchas,
  fotosLocal,
  localServicios,
  locales,
  servicios,
  usuarios,
  visitasEnlacePublico,
  type Db,
} from '@spotbook/database';
import { buildWhatsappContactoLink } from '../common/whatsapp-link.util';
import { DB } from '../common/database.module';

@Injectable()
export class LocalesService {
  constructor(@Inject(DB) private readonly db: Db) {}

  async obtenerDetalle(id: string) {
    const local = await this.assertAprobado(id);

    const [fotos, serviciosLocal, canchasLocal, [propietario]] = await Promise.all([
      this.db.select().from(fotosLocal).where(eq(fotosLocal.localId, id)),
      this.db
        .select({ nombre: servicios.nombre })
        .from(localServicios)
        .innerJoin(servicios, eq(localServicios.servicioId, servicios.id))
        .where(eq(localServicios.localId, id)),
      this.db.select().from(canchas).where(eq(canchas.localId, id)),
      this.db
        .select({ telefono: usuarios.telefono })
        .from(usuarios)
        .where(eq(usuarios.id, local.propietarioId))
        .limit(1),
    ]);

    return {
      id: local.id,
      nombre: local.nombre,
      direccionTexto: local.direccionTexto,
      ciudad: local.ciudad,
      correoContacto: local.correoContacto,
      instagram: local.instagram,
      facebook: local.facebook,
      fotos,
      servicios: serviciosLocal.map((s) => s.nombre),
      canchas: canchasLocal,
      // Si el propietario cargó un WhatsApp directo del local (US3), se usa ese; si no, se sigue
      // derivando del teléfono de su cuenta como hasta ahora (FR-013, sin cambio de comportamiento
      // para locales que no lo hayan definido).
      whatsappContacto: buildWhatsappContactoLink({
        telefonoPropietario: local.whatsappDirecto ?? propietario.telefono,
        nombreLocal: local.nombre,
      }),
    };
  }

  /** Registra una visita a la página pública del local (FR-006 de 005-enlace-publico-qr). */
  async registrarVisita(localId: string) {
    await this.assertAprobado(localId);
    const [visita] = await this.db
      .insert(visitasEnlacePublico)
      .values({ localId })
      .returning({ id: visitasEnlacePublico.id });
    return visita;
  }

  /** Mismo guard que el detalle público: 404 si el local no existe o no está aprobado (FR-003). */
  private async assertAprobado(id: string) {
    const [local] = await this.db.select().from(locales).where(eq(locales.id, id)).limit(1);
    if (!local || local.estadoAprobacion !== 'aprobado') {
      throw new NotFoundException('Local no encontrado');
    }
    return local;
  }
}
