import { Module } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { ConfigModule } from '@nestjs/config';
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';
import { DatabaseModule } from './common/database.module';
import { throttlerConfig } from './common/throttler.config';
import { AuthModule } from './auth/auth.module';
import { PropietarioModule } from './propietario/propietario.module';
import { JugadorModule } from './jugador/jugador.module';
import { SuperAdminModule } from './superadmin/superadmin.module';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    ThrottlerModule.forRoot(throttlerConfig),
    DatabaseModule,
    AuthModule,
    // PropietarioModule antes que JugadorModule: registra 'locales/me' (literal)
    // antes que 'locales/:id' (dinámico) sobre el mismo prefijo de ruta.
    PropietarioModule,
    JugadorModule,
    SuperAdminModule,
  ],
  providers: [{ provide: APP_GUARD, useClass: ThrottlerGuard }],
})
export class AppModule {}
