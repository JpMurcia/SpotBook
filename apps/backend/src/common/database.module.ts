import { Global, Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createDb } from '@spotbook/database';

export const DB = Symbol('DB');

const DEFAULT_DATABASE_URL =
  'postgresql://admin_canchas:canchas_secure_password_2026@localhost:5401/canchas_db';

@Global()
@Module({
  providers: [
    {
      provide: DB,
      inject: [ConfigService],
      useFactory: (config: ConfigService) =>
        createDb(config.get<string>('DATABASE_URL') ?? DEFAULT_DATABASE_URL),
    },
  ],
  exports: [DB],
})
export class DatabaseModule {}
