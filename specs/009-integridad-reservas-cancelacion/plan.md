# Implementation Plan: Integridad de reservas y cancelación
**Spec**: [spec.md](spec.md) | **Date**: 2026-12-25

## Summary
Causa raíz del 500: `reservas.turno_id` es `UNIQUE` y la cancelación solo cambia el estado, así que la fila cancelada bloquea la nueva. Se reemplaza por un índice único parcial (`WHERE estado = 'confirmada'`). El resto son validaciones en servicios y UI.

## Technical Context
NestJS + Drizzle + PostgreSQL; Expo; Next.js. Sin dependencias nuevas. Migración Drizzle nueva. Tests con Jest + Supertest.

## Constitution Check
Zod como fuente única de tipos; Swagger actualizado; aislamiento por propietario conservado; verificación contra backend real; Tailwind/NativeWind. Sin violaciones.

## Project Structure
`packages/database/src/schema.ts` y `migrations/`, `packages/shared-types/src/reserva.ts`, `apps/backend/src/{jugador/reservas,propietario/solicitudes-cancelacion}.service.ts`, `apps/backend/test/`, `apps/mobile/src/{screens/MisReservasScreen.tsx,lib/api.ts}`, `apps/web/src/app/propietario/solicitudes/page.tsx`.
