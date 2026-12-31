# Modo demo sin red para el APK de prueba

**Intención**: probar el APK antes de publicar, sin red ni backend y con datos cargados.
**Aprobado**: 2026-12-30.

## Alcance

- El perfil `preview` de EAS compila en modo demo; el perfil `produccion` usa el backend real.
- Datos del seed de Florencia, con horarios a partir de hoy.
- Entra el jugador de prueba; también se puede registrar.
- Buscar, filtrar, ver local, reservar, ver reservas y pedir cancelación.
- Ubicación fija en Florencia. Sin mapa, fotos remotas ni WhatsApp.
- Las reservas y registros viven en memoria: se borran al cerrar la app.

**No es objetivo**: sincronizar con el backend, panel de propietario, publicar el APK demo.

## Opciones consideradas

1. **Datos dentro de la app** (elegida): funciona sin red; duplica una parte de las reglas del backend.
2. Backend publicado: sigue necesitando red.
3. Backend dentro del teléfono: PostgreSQL y NestJS no corren ahí.
