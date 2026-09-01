# Contrato externo: Meta Cloud API (WhatsApp Business Platform)

**Dirección**: saliente — `apps/backend` → Meta. A diferencia de los demás contratos del proyecto
(p. ej. [contracts de 001](../../001-sistema-reservas/contracts/), que documentan lo que
`apps/backend` expone a `apps/web`/`apps/mobile`), este documenta lo que `apps/backend` consume de
un tercero.

## Enviar notificación de reserva confirmada

`POST https://graph.facebook.com/v23.0/{WHATSAPP_META_PHONE_NUMBER_ID}/messages`

**Headers**:

```
Authorization: Bearer {WHATSAPP_META_ACCESS_TOKEN}
Content-Type: application/json
```

**Body**:

```json
{
  "messaging_product": "whatsapp",
  "recipient_type": "individual",
  "to": "573102828537",
  "type": "template",
  "template": {
    "name": "{WHATSAPP_META_TEMPLATE_NAME}",
    "language": { "code": "{WHATSAPP_META_TEMPLATE_LANG}" },
    "components": [
      {
        "type": "body",
        "parameters": [
          { "type": "text", "text": "{nombreCancha}" },
          { "type": "text", "text": "{fecha}" },
          { "type": "text", "text": "{horaInicio}" }
        ]
      }
    ]
  }
}
```

- `to`: teléfono del propietario en E.164 sin `+` — mismo dato y mismo saneo
  (`replace(/[^\d]/g, '')`) que ya usa `whatsapp-link.util.ts` hoy.
- `template.name` / `language.code`: configurables por variable de entorno; dependen de la
  plantilla que Meta apruebe (spec.md → Assumptions, aún pendiente de texto final).
- `components[0].parameters`: el orden DEBE coincidir exactamente con las variables `{{1}}`,
  `{{2}}`, `{{3}}` del texto aprobado por Meta — mismo orden que el mensaje manual actual
  (nombreCancha, fecha, horaInicio).

**Respuesta exitosa** (`200 OK`):

```json
{
  "messaging_product": "whatsapp",
  "contacts": [{ "input": "573102828537", "wa_id": "573102828537" }],
  "messages": [{ "id": "wamid.HBgL..." }]
}
```

→ `messages[0].id` se guarda como `proveedor_message_id` (ver [data-model.md](../data-model.md)).

**Respuesta de error** (`4xx`/`5xx`), forma general:

```json
{
  "error": {
    "message": "...",
    "type": "OAuthException",
    "code": 190,
    "error_subcode": 0,
    "fbtrace_id": "..."
  }
}
```

→ `error.message` (+ status HTTP) se guarda como `error_detalle`. Nunca se relanza hacia el
controller de `POST /reservas` (FR-005 de spec.md) — ver [research.md §2](../research.md).

**Casos de error esperables durante desarrollo** (con el test number, ver
[research.md §6](../research.md)):

- `code 100` — plantilla no encontrada o todavía no aprobada.
- `code 131030` — destinatario fuera de la lista de números verificados del test number (límite
  de 5).
- `401` — token temporal de 24h expirado (hay que regenerarlo manualmente durante desarrollo).

## Fuera de alcance de este contrato

- Consultar el estado de una plantilla (endpoint de gestión de plantillas de Meta): no se necesita
  código para esto en esta iteración — la aprobación se gestiona manualmente desde Meta Business
  Manager (spec.md → Assumptions).
- Webhooks de estado de entrega (`sent`/`delivered`/`read`): fuera de alcance de spec.md (FR-007
  solo exige registrar el intento de envío, no su confirmación de lectura) — posible feature
  futura.
