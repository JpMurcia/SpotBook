# Implementation Plan: Catálogo de canchas
**Spec**: [spec.md](spec.md) | **Date**: 2026-12-25

## Summary
Tres columnas opcionales en `canchas`, sus tipos Zod y su presentación. Pádel solo si se aprueba (valor nuevo de enum).

## Technical Context
Drizzle (migración), NestJS, Next.js, Expo.

## Constitution Check
Zod único, Swagger, migración compatible. Sin violaciones.

## Project Structure
`packages/{database,shared-types}`, `apps/backend/src/*/canchas*`, vistas web y móvil que hoy usan `DEPORTE_LABEL`.
