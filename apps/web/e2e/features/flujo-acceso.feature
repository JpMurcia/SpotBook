Feature: Acceso, sesión y uso móvil del panel web (012)

  Background:
    Given el navegador no tiene un accessToken guardado en localStorage
    And se visita "/login"

  Scenario: Cerrar sesión
    Given una sesión de propietario válida
    When abre la ruta "/propietario/locales"
    Then el menú muestra quién está conectado
    When cierra la sesión
    Then termina en "/login" y no queda nada de la sesión

  Scenario: Sin sesión no se entra al panel
    When abre la ruta "/propietario/dashboard"
    Then termina en "/login" y no queda nada de la sesión

  Scenario: Un token vencido se renueva sin molestar
    Given una sesión de propietario válida
    And el token de acceso venció y la renovación funciona
    When abre la ruta "/propietario/locales"
    Then ve sus locales y queda guardado el token nuevo

  Scenario: Si la renovación falla se vuelve al login
    Given una sesión de propietario válida
    And el token de acceso venció y la renovación falla
    When abre la ruta "/propietario/locales"
    Then termina en "/login" y no queda nada de la sesión

  Scenario: Un propietario no entra al panel de administración
    Given una sesión de propietario válida
    When abre la ruta "/admin/locales"
    Then termina en la ruta "/propietario/locales"

  Scenario: Un jugador no entra al panel web
    Given el login responde con una cuenta de jugador
    When envía el formulario de ingreso
    Then ve "Esta cuenta es de jugador. Usa la app móvil de SpotBook."

  Scenario: Un dueño nuevo crea su cuenta desde la portada
    Given el registro funciona
    When abre la ruta "/"
    And entra a "Registrar mi local" y completa sus datos
    Then se crea una cuenta de propietario y llega a "Nuevo local"

  Scenario: El registro avisa si el teléfono ya existe
    Given el registro responde que ya existe
    When abre la ruta "/registro"
    And completa sus datos de registro
    Then ve "El teléfono o email ya está registrado"

  Scenario: El panel se puede usar en un teléfono
    Given una sesión de propietario válida
    And una pantalla de 375 píxeles de ancho
    When abre la ruta "/propietario/locales"
    Then el menú está plegado y se abre con su botón
    And ninguna pantalla del panel se desplaza en horizontal

  Scenario: El panel de administración se puede usar en un teléfono
    Given una sesión de superadmin con datos en sus tablas
    And una pantalla de 375 píxeles de ancho
    Then ninguna pantalla de administración se desplaza en horizontal
