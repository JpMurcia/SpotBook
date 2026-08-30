import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { DatabaseModule } from './common/database.module';
import { AuthModule } from './auth/auth.module';
import { JugadorModule } from './jugador/jugador.module';

@Module({
  imports: [ConfigModule.forRoot({ isGlobal: true }), DatabaseModule, AuthModule, JugadorModule],
})
export class AppModule {}
