// Se ejecuta antes de cargar cada archivo de test (ver setupFiles en jest-e2e.json),
// así que sobreescribe process.env antes de que AppModule/ConfigService lo lean.
process.env.DATABASE_URL =
  'postgresql://admin_canchas:canchas_secure_password_2026@localhost:5401/canchas_test_db';
process.env.JWT_ACCESS_SECRET = 'test-access-secret';
process.env.JWT_REFRESH_SECRET = 'test-refresh-secret';
// Límite alto por defecto para que los tests funcionales no choquen con el
// rate limiter de /auth — throttler.e2e-spec.ts lo baja explícitamente para
// probar el límite real de forma aislada.
process.env.THROTTLE_AUTH_LIMIT = '1000';
