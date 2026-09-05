Feature: Gestión de canchas y bloqueo de turnos (web propietario)

  Background:
    Given el navegador no tiene un accessToken guardado en localStorage
    And se visita "/login"

  Scenario: Login exitoso redirige a Mis Locales
    Given POST /auth/login responde MOCK_LOGIN_OK con usuario.rol = "propietario"
    When el propietario completa el formulario y envía
    Then el botón muestra el texto "Ingresando..." y queda deshabilitado
    And al resolver, el navegador redirige a "/propietario/locales"
    And accessToken queda guardado en localStorage bajo la clave "spotbook_access_token"

  Scenario: Login de un superadmin redirige al panel de administración
    Given POST /auth/login responde MOCK_LOGIN_OK con usuario.rol = "superadmin"
    When el usuario completa el formulario y envía
    Then el navegador redirige a "/admin/locales" en lugar de "/propietario/locales"

  Scenario: Mis Locales muestra el estado vacío cuando el propietario no tiene locales
    Given una sesión de propietario válida
    And GET /locales/me responde MOCK_MIS_LOCALES_EMPTY
    When se visita "/propietario/locales"
    Then se muestra el texto "Todavía no tienes locales registrados."
    And el link "Enlace y QR →" no se muestra para ningún local (no hay ninguno)

  Scenario: El link "Enlace y QR" solo aparece para locales aprobados
    Given GET /locales/me responde MOCK_MIS_LOCALES_OK (un local "aprobado" y otro "pendiente")
    When se visita "/propietario/locales"
    Then la tarjeta del local "aprobado" muestra el link "Enlace y QR →"
    And la tarjeta del local "pendiente" no muestra ese link

  Scenario: Ver la grilla de turnos de una cancha para hoy
    Given una sesión de propietario válida en "/propietario/locales/:id/canchas/:canchaId/turnos"
    And GET /canchas/:canchaId/turnos responde MOCK_TURNOS_PROPIETARIO_OK
    When la página termina de cargar
    Then se muestran 3 turnos con sus 3 estilos distintos (disponible/reservado/bloqueado)
    And el turno bloqueado muestra el texto "Mantenimiento" como motivoBloqueo
    And solo el turno bloqueado muestra el botón "Liberar"

  Scenario: Bloquear un turno disponible con un motivo sugerido
    Given la grilla de turnos muestra un turno "disponible" a las 08:00
    And POST /canchas/:id/turnos/bloqueo responde MOCK_BLOQUEAR_OK
    When el propietario toca el turno de las 08:00
    Then se abre el modal "Bloquear horario manualmente" con la fecha y hora del turno
    When el propietario toca el chip "Mantenimiento" y luego el botón "Bloquear"
    Then el modal se cierra
    And se vuelve a pedir GET /canchas/:id/turnos, ahora reflejando el turno como bloqueado

  Scenario: Intentar bloquear un turno que ya fue tomado (carrera con un jugador)
    Given el modal "Bloquear horario manualmente" está abierto para un turno
    And POST /canchas/:id/turnos/bloqueo responde MOCK_BLOQUEAR_409
    When el propietario toca "Bloquear"
    Then se muestra el mensaje de error de MOCK_BLOQUEAR_409 bajo el selector de fecha
    And el modal permanece abierto, sin perder el motivo ya escrito

  Scenario: Liberar un turno bloqueado
    Given la grilla muestra un turno "bloqueado"
    And DELETE /canchas/:id/turnos/:turnoId/bloqueo responde MOCK_LIBERAR_OK
    When el propietario toca "Liberar" sobre ese turno
    Then se vuelve a pedir GET /canchas/:id/turnos
    And el turno pasa a mostrarse con el estilo de "disponible"

  Scenario: Generar y descargar el QR del enlace público
    Given una sesión de propietario válida en "/propietario/locales/:id/enlace"
    And GET /locales/:id/metricas-enlace responde MOCK_METRICAS_ENLACE_OK
    When la página termina de cargar
    Then el input de enlace muestra "http://localhost:3000/local/:id"
    And el <canvas> contiene un QR generado a partir de ese mismo enlace (sin llamada de red adicional)
    And el panel de desempeño muestra "42" visitas y "7" reservas atribuidas
    When el propietario toca "Copiar"
    Then el texto del botón cambia temporalmente a "Copiado"

  # Casos borde de spec.md §4 ("Formulario inválido", "Multi-tenant", "Concurrencia")
  Scenario: El backend rechaza una fecha inválida al listar los turnos
    Given una sesión de propietario válida
    And GET /canchas/:canchaId/turnos responde MOCK_TURNOS_400
    When se visita "/propietario/locales/:id/canchas/:canchaId/turnos"
    Then se muestra el mensaje de error de MOCK_TURNOS_400 en vez de la grilla de turnos

  Scenario: Un propietario no puede ver las canchas de un local ajeno
    Given una sesión de propietario válida
    And GET /locales/:id/canchas responde MOCK_CANCHAS_LOCAL_403
    When se visita "/propietario/locales/:id/canchas"
    Then se muestra el mensaje de error de MOCK_CANCHAS_LOCAL_403 en vez de la lista de canchas

  Scenario: Liberar un turno que otra pestaña ya liberó
    Given la grilla muestra un turno "bloqueado"
    And DELETE /canchas/:id/turnos/:turnoId/bloqueo responde MOCK_LIBERAR_409
    When el propietario toca "Liberar" sobre ese turno
    Then se muestra el mensaje de error de MOCK_LIBERAR_409
    And el turno sigue mostrándose como "bloqueado" porque no hubo un refetch exitoso

  Scenario: El dashboard muestra las métricas del día para el propietario
    Given una sesión de propietario válida
    And GET /propietario/dashboard responde MOCK_DASHBOARD_OK
    When se visita "/propietario/dashboard"
    Then se muestran las 3 tarjetas de Reservas hoy, Ocupación hoy e Ingresos estimados hoy con los valores de MOCK_DASHBOARD_OK
