import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module';
import { WhatsappModule } from '../common/whatsapp/whatsapp.module';
import { CanchasController } from './canchas.controller';
import { CanchasService } from './canchas.service';
import { LocalesController } from './locales.controller';
import { LocalesService } from './locales.service';
import { TurnosController } from './turnos.controller';
import { TurnosService } from './turnos.service';
import { ReservasController } from './reservas.controller';
import { ReservasService } from './reservas.service';

@Module({
  imports: [AuthModule, WhatsappModule],
  // Orden importa: CanchasController registra 'canchas/search' (literal) antes que
  // TurnosController registre 'canchas/:id/turnos' (dinámico) sobre el mismo prefijo.
  controllers: [CanchasController, TurnosController, LocalesController, ReservasController],
  providers: [CanchasService, LocalesService, TurnosService, ReservasService],
})
export class JugadorModule {}
