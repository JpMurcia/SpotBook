import { Inject, Injectable, Logger } from '@nestjs/common';
import { notificacionesWhatsapp, type Db } from '@spotbook/database';
import { DB } from '../database.module';
import { WhatsappCloudApiClient, WhatsappCloudApiError } from './whatsapp-cloud-api.client';

export interface NotificarConfirmacionParams {
  reservaId: string;
  propietarioId: string;
  telefonoPropietario: string;
  nombreCancha: string;
  fecha: string;
  horaInicio: string;
}

@Injectable()
export class WhatsappNotificacionesService {
  private readonly logger = new Logger(WhatsappNotificacionesService.name);

  constructor(
    @Inject(DB) private readonly db: Db,
    private readonly client: WhatsappCloudApiClient,
  ) {}

  // Nunca relanza: se invoca sin `await` desde ReservasService.crear(), así que una
  // excepción no atrapada acá tumbaría el proceso entero, no solo esta reserva.
  async notificarConfirmacion(params: NotificarConfirmacionParams): Promise<void> {
    try {
      const { messageId } = await this.client.enviarNotificacionReserva({
        telefono: params.telefonoPropietario,
        nombreCancha: params.nombreCancha,
        fecha: params.fecha,
        horaInicio: params.horaInicio,
      });

      await this.db.insert(notificacionesWhatsapp).values({
        reservaId: params.reservaId,
        propietarioId: params.propietarioId,
        estado: 'enviado',
        proveedorMessageId: messageId,
      });
    } catch (error) {
      const errorDetalle =
        error instanceof WhatsappCloudApiError
          ? [
              error.httpStatus ? `HTTP ${error.httpStatus}` : null,
              error.metaErrorCode ? `código Meta ${error.metaErrorCode}` : null,
              error.message,
            ]
              .filter(Boolean)
              .join(' — ')
          : error instanceof Error
            ? error.message
            : String(error);

      this.logger.error(
        `No se pudo notificar la reserva ${params.reservaId} al propietario ${params.propietarioId}: ${errorDetalle}`,
      );

      await this.db
        .insert(notificacionesWhatsapp)
        .values({
          reservaId: params.reservaId,
          propietarioId: params.propietarioId,
          estado: 'fallido',
          errorDetalle,
        })
        .catch((dbError) => {
          // Si ni siquiera se puede registrar el fallo, se loguea y se abandona —
          // nunca se relanza (seguiría siendo una notificación, no la reserva).
          this.logger.error(
            `Además, no se pudo registrar el intento fallido de la reserva ${params.reservaId}: ${
              dbError instanceof Error ? dbError.message : String(dbError)
            }`,
          );
        });
    }
  }
}
