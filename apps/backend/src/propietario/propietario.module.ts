import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module';
import { LocalesController } from './locales.controller';
import { LocalesService } from './locales.service';
import { FotosController } from './fotos.controller';
import { FotosService } from './fotos.service';
import { ServiciosController } from './servicios.controller';
import { ServiciosService } from './servicios.service';
import { CanchasController } from './canchas.controller';
import { CanchasService } from './canchas.service';
import { TurnosController } from './turnos.controller';
import { TurnosService } from './turnos.service';
import { SolicitudesCancelacionController } from './solicitudes-cancelacion.controller';
import { SolicitudesCancelacionService } from './solicitudes-cancelacion.service';
import { DashboardController } from './dashboard.controller';
import { DashboardService } from './dashboard.service';
import { ReservasController } from './reservas.controller';
import { ReservasService } from './reservas.service';

@Module({
  imports: [AuthModule],
  // LocalesController (GET /locales/me, literal) debe registrarse antes que
  // el JugadorModule.LocalesController (GET /locales/:id, dinámico) en AppModule
  // para que '/locales/me' no sea interceptado por el patrón ':id'.
  controllers: [
    LocalesController,
    FotosController,
    ServiciosController,
    CanchasController,
    TurnosController,
    SolicitudesCancelacionController,
    DashboardController,
    ReservasController,
  ],
  providers: [
    LocalesService,
    FotosService,
    ServiciosService,
    CanchasService,
    TurnosService,
    SolicitudesCancelacionService,
    DashboardService,
    ReservasService,
  ],
})
export class PropietarioModule {}
