# Implementation Plan: Gestión completa del local
**Spec**: [spec.md](spec.md) | **Date**: 2026-12-25

## Summary
El backend ya expone `PATCH /canchas/:id`, `POST /locales/:id/canchas`, `PUT /locales/:id/servicios`, `POST /locales/:id/fotos` y `PATCH /locales/:id`. Falta sobre todo UI web, más leer servicios y fotos propios y borrar fotos.

## Technical Context
Next.js 14 + Tailwind, NestJS. Sin migraciones ni dependencias.

## Constitution Check
Aislamiento con `assertPropietario` en los endpoints nuevos; Zod y Swagger; verificación en navegador. Sin violaciones.

## Project Structure
`apps/web/src/app/propietario/locales/[id]/{canchas,editar}/page.tsx`, `apps/web/src/lib/api.ts`, `apps/backend/src/propietario/{fotos,servicios}.{controller,service}.ts`.
