Feature: Página pública de un local vía enlace o QR

  Scenario: Un visitante sin sesión ve el detalle del local y sus horarios de hoy
    Given GET /locales/:id responde MOCK_LOCAL_DETALLE_OK
    And GET /canchas/:id/turnos responde MOCK_TURNOS_OK para cada cancha del local
    When se visita "/local/:id" sin ningún token en localStorage
    Then se muestra el nombre, dirección, fotos y chips de servicios del local
    And se muestra el botón "Contactar por WhatsApp" enlazando a whatsappContacto
    And se muestra el horario "23:59" como disponible para la cancha correspondiente
    And no se ofrece el horario "00:00", que ya pasó
    And la cancha muestra su superficie y medidas

  Scenario: Registro de visita es "fire-and-forget" y no bloquea el render
    Given GET /locales/:id responde MOCK_LOCAL_DETALLE_OK
    And POST /locales/:id/visitas responde con un error 500 simulado
    When se visita "/local/:id"
    Then la página igual termina de renderizar el detalle del local con éxito
    And no se muestra ningún mensaje de error relacionado con el registro de la visita

  Scenario: Enlace a un local inexistente muestra la pantalla de no encontrado
    Given GET /locales/:id responde MOCK_LOCAL_DETALLE_404
    When se visita "/local/:id-invalido"
    Then se muestra el título "Local no encontrado"
    And se muestra el texto "Este enlace no corresponde a un local disponible en SpotBook."

  Scenario: Una cancha sin turnos disponibles hoy lo comunica explícitamente
    Given GET /locales/:id responde MOCK_LOCAL_DETALLE_OK con una única cancha
    And GET /canchas/:id/turnos para esa cancha responde con un array vacío (todos ocupados o sin configurar)
    When se visita "/local/:id"
    Then bajo el nombre de esa cancha se muestra "Sin horarios disponibles hoy."

  # Caso borde de spec.md §4 ("Errores 5xx")
  Scenario: Un error 500 al cargar el detalle también muestra la pantalla de no encontrado
    Given GET /locales/:id responde MOCK_LOCAL_DETALLE_500
    When se visita "/local/:id"
    Then se muestra el título "Local no encontrado"
