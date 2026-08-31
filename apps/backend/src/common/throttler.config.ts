import type { ThrottlerModuleOptions } from '@nestjs/throttler';

export const throttlerConfig: ThrottlerModuleOptions = [
  {
    name: 'default',
    ttl: 60000,
    limit: 60,
  },
];

/** Límite más estricto para /auth/register y /auth/login (fuerza bruta). */
export const AUTH_THROTTLE_LIMIT = Number(process.env.THROTTLE_AUTH_LIMIT ?? 5);
