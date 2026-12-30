# Implementation Plan: Reserva móvil completa
**Spec**: [spec.md](spec.md) | **Date**: 2026-12-25

## Summary
Estado "cancha seleccionada" en el detalle y botones con `Linking`. Único cambio de backend: lat/lng en `GET /locales/:id`.

## Technical Context
Expo + NativeWind. Sin dependencias. Tests con jest-cucumber y MSW; verificación visual en dispositivo (pendiente de entorno).

## Constitution Check
NativeWind, tipos Zod, Swagger. La verificación visual no se puede declarar sin dispositivo.

## Project Structure
`apps/mobile/{App.tsx,src/screens/{LocalDetalle,Mapa}Screen.tsx}`, `apps/backend/src/jugador/locales.service.ts`, `packages/test-fixtures`.
