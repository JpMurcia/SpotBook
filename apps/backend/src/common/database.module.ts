import { Global, Inject, Module, type OnModuleDestroy } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createDbWithClient } from '@spotbook/database';

export const DB = Symbol('DB');
const DB_CONNECTION = Symbol('DB_CONNECTION');

const DEFAULT_DATABASE_URL =
  'postgresql://admin_canchas:canchas_secure_password_2026@localhost:5401/canchas_db';

@Global()
@Module({
  providers: [
    {
      provide: DB_CONNECTION,
      inject: [ConfigService],
      useFactory: (config: ConfigService) =>
        createDbWithClient(config.get<string>('DATABASE_URL') ?? DEFAULT_DATABASE_URL),
    },
    {
      provide: DB,
      inject: [DB_CONNECTION],
      useFactory: (conexion: ReturnType<typeof createDbWithClient>) => conexion.db,
    },
  ],
  exports: [DB],
})
export class DatabaseModule implements OnModuleDestroy {
  constructor(
    @Inject(DB_CONNECTION) private readonly conexion: ReturnType<typeof createDbWithClient>,
  ) {}

  async onModuleDestroy() {
    await this.conexion.client.end();
  }
}
