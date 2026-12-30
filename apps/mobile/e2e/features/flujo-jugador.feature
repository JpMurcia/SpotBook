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

  # 009-integridad-reservas-cancelacion, US2
  Scenario: Solicitar la cancelación de una reserva futura
    Given la jugadora está en Mis reservas
    Then solo la reserva futura confirmada ofrece "Solicitar cancelación"
    When la jugadora pide cancelarla con el motivo "Lluvia"
    Then se envía el motivo y la reserva muestra "Cancelación pendiente"

  Scenario: La solicitud de cancelación es rechazada por el servidor
    Given la jugadora está en Mis reservas
    And POST solicitudes-cancelacion responde MOCK_SOLICITAR_CANCELACION_409
    When la jugadora pide cancelarla con el motivo "Lluvia"
    Then se muestra el mensaje de error y puede reintentar

  # 011-reserva-movil-completa
  Scenario: Elegir otra cancha del mismo local
    Given un local con fútbol 5 y voleibol, abierto desde la tarjeta de fútbol
    When la jugadora elige "Voleibol" y toca su turno
    Then el resumen de reserva es de "Voleibol"

  Scenario: Llegar filtrando por voleibol preselecciona esa cancha
    Given la búsqueda devuelve la cancha de voleibol de un local con dos deportes
    When la jugadora abre el local
    Then ve los turnos de "Voleibol"

  Scenario: Dos canchas del mismo deporte se distinguen
    Given el local tiene dos canchas de fútbol 5
    When la jugadora abre el local
    Then puede elegir entre "Fútbol 5 · 1" y "Fútbol 5 · 2"

  Scenario: Un local sin canchas lo dice
    Given el local no tiene canchas
    When la jugadora abre el local
    Then ve "Este local todavía no tiene canchas para reservar."

  Scenario: Los turnos que ya pasaron no se ofrecen
    Given la jugadora está en A4 Detalle de Local viendo un turno disponible
    Then el turno de las 00:00 de hoy no aparece

  Scenario: Contactar al local y llegar
    Given la jugadora está en A4 Detalle de Local viendo un turno disponible
    Then ofrece WhatsApp, Instagram y Cómo llegar, pero no Facebook ni correo
    When la jugadora toca cada uno
    Then se abren los enlaces del local

  Scenario: Un solo pin por local con el precio desde
    Given la búsqueda devuelve dos canchas del mismo local
    Then el mapa tiene un solo pin con "Desde $40.000"

  Scenario: La pestaña Buscar lleva al campo de búsqueda
    Given la jugadora está en A3 Mapa con MOCK_BUSCAR_CANCHAS_OK
    When la jugadora toca la pestaña "Buscar"
    Then la pestaña "Buscar" queda activa y el campo de búsqueda toma el foco

  # 013-catalogo-canchas
  Scenario: La cancha se reconoce por su nombre en el detalle y en mis reservas
    Given la jugadora está en A4 Detalle de Local viendo un turno disponible
    Then ve la superficie y las medidas de la cancha
    When vuelve y abre sus reservas
    Then la reserva dice en qué cancha es

  # 013, historia 2
  Scenario: Filtrar el mapa por pádel
    Given la jugadora está en el mapa
    When toca el filtro "Pádel"
    Then se busca con deporte=padel
