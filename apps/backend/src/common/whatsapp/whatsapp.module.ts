import { Module } from '@nestjs/common';
import { WhatsappCloudApiClient } from './whatsapp-cloud-api.client';
import { WhatsappNotificacionesService } from './whatsapp-notificaciones.service';

@Module({
  providers: [WhatsappCloudApiClient, WhatsappNotificacionesService],
  exports: [WhatsappNotificacionesService],
})
export class WhatsappModule {}
