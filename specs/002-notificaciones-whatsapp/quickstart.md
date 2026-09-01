# Quickstart: Notificaciones Automáticas por WhatsApp

Valida de punta a punta el flujo descrito en [spec.md](spec.md) (User Story 1 y 2). Requiere haber
completado antes el [quickstart.md de 001](../001-sistema-reservas/quickstart.md) (stack levantado,
datos sembrados).

## Prerrequisitos

1. Una app en [Meta for Developers](https://developers.facebook.com/) con el producto WhatsApp
   agregado — genera automáticamente un test number, un `WHATSAPP_META_PHONE_NUMBER_ID` y un token
   temporal de 24h (ver [research.md §6](research.md)).
2. El número de WhatsApp del propietario sembrado (`packages/database/src/seed.ts`) agregado como
   destinatario verificado del test number (máx. 5 — Meta for Developers → WhatsApp → API Setup →
   "To").
3. Una plantilla creada en Meta Business Manager con las 3 variables (cancha, fecha, hora):
   "Aprobada" para probar el envío exitoso (Paso 3); puede estar "En revisión" para probar el
   fallo controlado (Paso 4).
4. Variables de entorno en `apps/backend`: `WHATSAPP_META_ACCESS_TOKEN`,
   `WHATSAPP_META_PHONE_NUMBER_ID`, `WHATSAPP_META_TEMPLATE_NAME`, `WHATSAPP_META_TEMPLATE_LANG`
   (ver [contracts/meta-cloud-api.md](contracts/meta-cloud-api.md)).

## Paso 1: Levantar el stack

```bash
docker compose up -d
npm run db:migrate
npm run dev:backend
```

## Paso 2: Confirmar una reserva

```bash
curl -X POST http://localhost:3001/reservas \
  -H "Authorization: Bearer <token de jugador sembrado>" \
  -H "Content-Type: application/json" \
  -d '{"turnoId": "<id del turno sembrado por T012 de 001>"}'
```

**Esperado**: `201 Created` con la reserva — respuesta idéntica a la de antes de esta feature
(FR-005: no cambia lo que ve el jugador).

## Paso 3: Verificar la notificación (caso éxito)

- El WhatsApp del propietario (número verificado en el prerrequisito 2) recibe el mensaje de
  plantilla con cancha/fecha/hora en menos de 1 minuto (SC-001).
- `SELECT * FROM notificaciones_whatsapp ORDER BY creado_en DESC LIMIT 1;` muestra
  `estado = 'enviado'` y `proveedor_message_id` no nulo.

## Paso 4: Verificar que un fallo no bloquea la reserva (US2)

- Cambiar temporalmente `WHATSAPP_META_ACCESS_TOKEN` a un valor inválido (o apuntar a una
  plantilla aún no aprobada) y reiniciar el backend.
- Repetir el Paso 2.
- **Esperado**: la reserva se confirma igual con `201 Created` (SC-002); no llega WhatsApp;
  `SELECT * FROM notificaciones_whatsapp ...` muestra la fila más reciente con
  `estado = 'fallido'` y `error_detalle` con el error devuelto por Meta.
- Restaurar el token/plantilla válidos al terminar.

## Paso 5: Confirmar que el enlace manual sigue intacto (SC-003)

- El flujo existente de `apps/mobile` que abre `wa.me` tras confirmar la reserva (ver
  [quickstart.md de 001, paso 5](../001-sistema-reservas/quickstart.md)) sigue funcionando
  exactamente igual, sin relación con el resultado de los pasos 3/4 de arriba.
