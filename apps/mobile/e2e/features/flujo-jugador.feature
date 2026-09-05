Feature: Login y búsqueda de canchas (mobile)

  Background:
    Given la app mobile arranca sin sesión guardada
    And se muestra la pantalla A1 Login

  Scenario: Login exitoso navega al mapa
    Given el endpoint POST /auth/login responde MOCK_LOGIN_OK
    When la jugadora completa teléfono y contraseña y toca "Iniciar sesión"
    Then se muestra el estado Loading de A1 (ActivityIndicator en lugar del botón)
    And al resolver la promesa se navega a la pantalla A3 Mapa
    And el accessToken y refreshToken de MOCK_LOGIN_OK quedan guardados en el almacenamiento de sesión del dispositivo

  Scenario: Login con credenciales inválidas permanece en la pantalla
    Given el endpoint POST /auth/login responde MOCK_LOGIN_401
    When la jugadora completa teléfono y contraseña y toca "Iniciar sesión"
    Then se muestra el texto "No pudimos iniciar sesión. Verifica tus datos e intenta de nuevo."
    And la pantalla sigue siendo A1 Login
    And no se guarda ningún token en el almacenamiento de sesión

  Scenario: Buscar canchas por deporte filtra los resultados en el mapa
    Given la jugadora está en A3 Mapa con MOCK_BUSCAR_CANCHAS_OK
    And ya se ve un Marker para "Cancha El Bosque"
    When la jugadora toca el chip "futbol_5"
    Then se dispara una nueva llamada a GET /canchas/search con deporte=futbol_5
    And mientras la respuesta está pendiente se muestra el overlay de Loading sobre el mapa
    And al resolver, el mapa muestra un Marker por cada cancha de MOCK_BUSCAR_CANCHAS_OK

  Scenario: Tocar un marker navega al detalle del local
    Given la jugadora está en A3 Mapa con al menos un Marker visible
    And GET /locales/:id responde MOCK_LOCAL_DETALLE_OK para ese local
    And GET /canchas/:id/turnos responde MOCK_TURNOS_OK para su primera cancha
    When la jugadora toca el Marker de "Cancha El Bosque"
    Then se navega a la pantalla A4 Detalle de Local
    And se muestran los turnos con estado "disponible" de MOCK_TURNOS_OK como filas tocables

  Scenario: Confirmar una reserva exitosamente
    Given la jugadora está en A4 Detalle de Local viendo un turno disponible
    And POST /reservas responde MOCK_CREAR_RESERVA_OK
    When la jugadora toca ese turno y luego toca "Confirmar" en A5
    Then se muestra el estado Loading (ActivityIndicator en lugar del botón "Confirmar")
    And al resolver se muestra el mensaje "¡Reserva confirmada!" con el botón "Contactar al local por WhatsApp"
    And el link de ese botón coincide con whatsappLink de MOCK_CREAR_RESERVA_OK

  Scenario: Confirmar una reserva sobre un turno que ya no está disponible
    Given la jugadora está en A5 Confirmar Reserva
    And POST /reservas responde MOCK_CREAR_RESERVA_409
    When la jugadora toca "Confirmar"
    Then se muestra el mensaje de error de MOCK_CREAR_RESERVA_409 bajo el título
    And la pantalla permanece en A5, sin navegar

  Scenario: Sesión expirada durante la confirmación de reserva fuerza logout
    Given la jugadora está en A5 Confirmar Reserva
    And POST /reservas responde MOCK_CREAR_RESERVA_401
    When la jugadora toca "Confirmar"
    Then no se muestra ningún mensaje de error genérico
    And se navega directamente a A1 Login (onSesionExpirada)

  # Casos borde de spec.md §4 ("Desconexión", "Latencia simulada")
  Scenario: Buscar canchas sin conexión reemplaza el mapa por un mensaje de error
    Given la jugadora está en A3 Mapa con MOCK_BUSCAR_CANCHAS_OK
    And GET /canchas/search falla por desconexión (sin respuesta HTTP)
    When la jugadora toca el chip "futbol_7"
    Then la pantalla completa del mapa (incluyendo los chips de filtro) se reemplaza por un texto de error, sin que la app se caiga

  Scenario: No se puede confirmar una reserva dos veces mientras la primera está en curso
    Given la jugadora está en A5 Confirmar Reserva
    And POST /reservas responde MOCK_CREAR_RESERVA_OK con una latencia de 300ms
    When la jugadora toca "Confirmar" y el botón desaparece durante el Loading
    Then no es posible volver a tocar "Confirmar" mientras la primera solicitud sigue pendiente
    And al resolver, se registra una única llamada a POST /reservas
