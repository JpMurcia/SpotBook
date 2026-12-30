const DEV_ACCESS_SECRET = 'dev-access-secret-change-me';
const DEV_REFRESH_SECRET = 'dev-refresh-secret-change-me';

/**
 * En producción (`NODE_ENV=production`), un secreto ausente o igual al default de
 * desarrollo permitiría forjar JWT válidos de cualquier rol — falla rápido en vez de
 * arrancar con un secreto público y conocido (ver ARCHITECTURE.md §8 y apps/backend/README.md).
 */
function resolveSecret(envValue: string | undefined, devDefault: string, envVarName: string): string {
  if (envValue && envValue !== devDefault) return envValue;

  if (process.env.NODE_ENV === 'production') {
    throw new Error(
      `${envVarName} no está configurado (o usa el valor de desarrollo) — es obligatorio definir un secreto real en producción, ver apps/backend/README.md`,
    );
  }

  return devDefault;
}

export function getJwtAccessSecret(): string {
  return resolveSecret(process.env.JWT_ACCESS_SECRET, DEV_ACCESS_SECRET, 'JWT_ACCESS_SECRET');
}

export function getJwtRefreshSecret(): string {
  return resolveSecret(process.env.JWT_REFRESH_SECRET, DEV_REFRESH_SECRET, 'JWT_REFRESH_SECRET');
}
