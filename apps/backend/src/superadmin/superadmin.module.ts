import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module';
import { LocalesController } from './locales.controller';
import { LocalesService } from './locales.service';
import { AnaliticasController } from './analiticas.controller';
import { AnaliticasService } from './analiticas.service';

@Module({
  imports: [AuthModule],
  controllers: [LocalesController, AnaliticasController],
  providers: [LocalesService, AnaliticasService],
})
export class SuperAdminModule {}
