# Implementation Plan: Acceso y sesión web
**Spec**: [spec.md](spec.md) | **Date**: 2026-12-25

## Summary
Reutiliza `/auth/refresh` y `/auth/register`. Guardia en los layouts, reintento ante 401 en `api.ts` (como en móvil) y `Sidebar` plegable.

## Technical Context
Next.js 14 + Tailwind. Sin dependencias ni migraciones.

## Constitution Check
Tailwind y tokens de marca; los guards del backend siguen siendo la barrera real. Sin violaciones.

## Project Structure
`apps/web/src/{lib/api.ts,components/Sidebar.tsx,app/{registro,login,propietario,admin}}`.
