import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { DatabaseModule } from './common/database.module';
import { AuthModule } from './auth/auth.module';
import { PropietarioModule } from './propietario/propietario.module';
import { JugadorModule } from './jugador/jugador.module';
import { SuperAdminModule } from './superadmin/superadmin.module';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    DatabaseModule,
    AuthModule,
    // PropietarioModule antes que JugadorModule: registra 'locales/me' (literal)
    // antes que 'locales/:id' (dinámico) sobre el mismo prefijo de ruta.
    PropietarioModule,
    JugadorModule,
    SuperAdminModule,
  ],
})
export class AppModule {}
