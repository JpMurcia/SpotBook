# Quickstart: Validación del Flujo Completo con Mocks y Mockups

Guía para correr y verificar el suite de mocks/Gherkin de esta feature una vez implementada
(`/speckit-tasks` + `/speckit-implement`). No requiere Docker, Postgres ni el backend real
levantado — es justamente lo que esta feature evita necesitar.

## Prerrequisitos

- Node.js y npm ya instalados (mismos que el resto del monorepo).
- Dependencias del workspace instaladas: `npm install` en la raíz (instala también
  `packages/test-fixtures` y las nuevas devDependencies de `apps/web`/`apps/mobile`).
- Navegador de Playwright instalado una sola vez: `npx playwright install chromium --with-deps`
  (solo necesario para el suite de `apps/web`; el de `apps/mobile` corre en Jest/Node puro).

## Ejecutar el suite web (Flujos B y C — Playwright + playwright-bdd)

```bash
npm run test:e2e -w apps/web
```

**Resultado esperado**: todos los escenarios de `apps/web/e2e/features/flujo-propietario.feature`
y `flujo-publico.feature` en verde (deben mapear 1:1 a los `Scenario:` de `spec.md` §3.2 y §3.3).
Ante un fallo, Playwright deja un trace navegable (`npx playwright show-trace`) y una captura del
paso que falló — usarlos para diagnosticar antes de tocar código de la app.

## Ejecutar el suite mobile (Flujo A — Jest + jest-cucumber + RNTL)

```bash
npm run test -w apps/mobile
```

**Resultado esperado**: todos los escenarios de `apps/mobile/e2e/features/flujo-jugador.feature`
en verde (deben mapear 1:1 a los `Scenario:` de `spec.md` §3.1). Corre en Node/JSDOM, sin necesidad
de Expo Go ni un emulador — coherente con la limitación ya registrada de no tener un dispositivo
disponible en este entorno.

## Verificar la matriz de casos borde (spec.md §4)

No es un comando separado: los escenarios de la sección 4 se implementan como escenarios Gherkin
adicionales (o casos de prueba dentro de los mismos `.feature`, según convenga en `tasks.md`) que
reutilizan las mismas fixtures con overrides puntuales (delay, código de error). Verificar que
`data-model.md` → "Escenario Gherkin → Fixture" no deja ninguna fixture de `spec.md` §2 sin al
menos un escenario o caso borde que la ejercite.

## Verificar que las fixtures no divergen del contrato real

```bash
npm run build -w packages/shared-types && npm run build -w packages/test-fixtures
```

Si algún esquema de `packages/shared-types` cambió de forma incompatible con una fixture existente,
este build falla en el `Schema.parse(...)` de la fixture afectada (research.md §4) — es la señal de
que esa fixture necesita actualizarse antes de que el suite de mocks vuelva a ser confiable.

## Qué NO valida este suite

- No reemplaza la verificación real contra el backend levantado (Principio III) para features de
  negocio nuevas — sigue siendo obligatorio hacer eso en el `tasks.md` de cada feature que toque
  `apps/backend`.
- No cubre los flujos de SuperAdmin, alta/edición de local ni solicitudes de cancelación (fuera de
  alcance de `spec.md`).
- No verifica notificaciones reales de WhatsApp (excluido explícitamente).
