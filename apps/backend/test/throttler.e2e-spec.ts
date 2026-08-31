import type { INestApplication } from '@nestjs/common';
import request from 'supertest';

describe('Rate limiting en /auth (e2e)', () => {
  let app: INestApplication;

  beforeAll(async () => {
    // Límite bajo SOLO para este archivo. require() dinámico (no import estático,
    // que Node/TS adelantaría por encima de esta asignación) para que
    // throttler.config.ts lea este valor y no el default alto de setup-env.ts.
    process.env.THROTTLE_AUTH_LIMIT = '5';
    // eslint-disable-next-line @typescript-eslint/no-var-requires
    const { Test } = require('@nestjs/testing');
    // eslint-disable-next-line @typescript-eslint/no-var-requires
    const { AppModule } = require('../src/app.module');

    const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = moduleRef.createNestApplication();
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  it('permite 5 intentos por minuto en /auth/login y bloquea el 6to con 429', async () => {
    const codigos: number[] = [];
    for (let i = 0; i < 6; i++) {
      const res = await request(app.getHttpServer())
        .post('/auth/login')
        .send({ identificador: 'nadie', password: 'x' });
      codigos.push(res.status);
    }

    expect(codigos.slice(0, 5)).toEqual([401, 401, 401, 401, 401]);
    expect(codigos[5]).toBe(429);
  });
});
