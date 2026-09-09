import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module';
import { LocalesController } from './locales.controller';
import { LocalesService } from './locales.service';
import { AnaliticasController } from './analiticas.controller';
import { AnaliticasService } from './analiticas.service';
import { PropietariosController } from './propietarios.controller';
import { PropietariosService } from './propietarios.service';
import { TurnosController } from './turnos.controller';
import { TurnosService } from './turnos.service';
import { ReservasController } from './reservas.controller';
import { ReservasService } from './reservas.service';

@Module({
  imports: [AuthModule],
  controllers: [
    LocalesController,
    AnaliticasController,
    PropietariosController,
    TurnosController,
    ReservasController,
  ],
  providers: [LocalesService, AnaliticasService, PropietariosService, TurnosService, ReservasService],
})
export class SuperAdminModule {}
