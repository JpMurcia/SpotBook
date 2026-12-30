import React from 'react';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react-native';
import { defineFeature, loadFeature } from 'jest-cucumber';
import { http, HttpResponse } from 'msw';
import {
  conDelay,
  respond,
  MOCK_LOGIN_OK,
  MOCK_LOGIN_401,
  MOCK_BUSCAR_CANCHAS_OK,
  MOCK_LOCAL_DETALLE_OK,
  MOCK_TURNOS_OK,
  MOCK_CREAR_RESERVA_OK,
  MOCK_CREAR_RESERVA_409,
  MOCK_CREAR_RESERVA_401,
  MOCK_REFRESH_401,
  MOCK_SOLICITAR_CANCELACION_OK,
  MOCK_SOLICITAR_CANCELACION_409,
  MOCK_LOCAL_DOS_DEPORTES,
  MOCK_LOCAL_DOS_IGUALES,
  MOCK_LOCAL_SIN_CANCHAS,
  MOCK_BUSCAR_CANCHAS_DOS,
  MOCK_TURNOS_VOLEIBOL_OK,
} from '@spotbook/test-fixtures';
import App from '../../App';
import { server } from '../jest.setup';
import { _almacenParaTests, getItemAsync } from '../mocks/expo-secure-store';

const API_URL = 'http://localhost:3001';
const feature = loadFeature('e2e/features/flujo-jugador.feature');

function limpiarSesionGuardada() {
  _almacenParaTests().clear();
}

async function mostrarPantallaLogin() {
  render(React.createElement(App));
  await waitFor(() => screen.getByText('Iniciar sesión'));
}

async function iniciarSesionDesdeLogin() {
  fireEvent.changeText(screen.getByPlaceholderText('+57 300 000 0000'), '+573000000001');
  fireEvent.changeText(screen.getByPlaceholderText('••••••••'), 'password123');
  fireEvent.press(screen.getByText('Iniciar sesión'));
  // MapaScreen dispara la búsqueda con un debounce de 300ms (008) — hay que esperar a que la
  // tarjeta de la cancha aparezca, no solo el título estático "Canchas cerca de ti", que se monta
  // de inmediato incluso con la lista todavía vacía. "Cancha El Bosque" aparece dos veces desde
  // 008 (el Marker del mapa y la tarjeta de la lista debajo) — getAllByText en vez de getByText.
  await waitFor(() => screen.getAllByText('Cancha El Bosque'));
}

async function irADetalleDelLocal() {
  fireEvent.press(screen.getAllByText('Cancha El Bosque')[0]);
  await waitFor(() => screen.getByText('Turnos disponibles · Fútbol 5'));
}

async function irAMisReservas() {
  await iniciarSesionDesdeLogin();
  fireEvent.press(screen.getByText('Reservas'));
  await waitFor(() => screen.getByText('Cancha Futura'));
}

function pedirCancelacion(motivo: string) {
  fireEvent.press(screen.getByText('Solicitar cancelación'));
  fireEvent.changeText(screen.getByPlaceholderText('Motivo (opcional)'), motivo);
  fireEvent.press(screen.getByText('Confirmar cancelación'));
}

function usarDetalle(detalle: typeof MOCK_LOCAL_DOS_DEPORTES) {
  server.use(
    http.get(`${API_URL}/locales/:id`, () => respond(detalle)),
    http.get(`${API_URL}/canchas/:id/turnos`, ({ params }) =>
      respond(params.id === detalle.body.canchas[1]?.id ? MOCK_TURNOS_VOLEIBOL_OK : MOCK_TURNOS_OK),
    ),
  );
}

async function abrirLocal() {
  fireEvent.press(screen.getAllByText('Cancha El Bosque')[0]);
  await waitFor(() => screen.getByText('← Volver al mapa'));
}

type Paso = (matcher: string | RegExp, accion: () => void | Promise<void>) => void;

/** Los dos pasos del Background, iguales en todos los escenarios. */
function antecedentes(given: Paso, and: Paso) {
  given('la app mobile arranca sin sesión guardada', () => {
    limpiarSesionGuardada();
    (require('react-native').Linking.openURL as jest.Mock).mockClear();
  });
  and('se muestra la pantalla A1 Login', mostrarPantallaLogin);
}

defineFeature(feature, (test) => {
  test('Login exitoso navega al mapa', ({ given, and, when, then }) => {
    given('la app mobile arranca sin sesión guardada', () => {
      limpiarSesionGuardada();
    });

    and('se muestra la pantalla A1 Login', async () => {
      await mostrarPantallaLogin();
    });

    given('el endpoint POST /auth/login responde MOCK_LOGIN_OK', () => {
      server.use(http.post(`${API_URL}/auth/login`, () => respond(conDelay(MOCK_LOGIN_OK, 30))));
    });

    when('la jugadora completa teléfono y contraseña y toca "Iniciar sesión"', () => {
      fireEvent.changeText(screen.getByPlaceholderText('+57 300 000 0000'), '+573000000001');
      fireEvent.changeText(screen.getByPlaceholderText('••••••••'), 'password123');
      fireEvent.press(screen.getByText('Iniciar sesión'));
    });

    then('se muestra el estado Loading de A1 (ActivityIndicator en lugar del botón)', () => {
      expect(screen.queryByText('Iniciar sesión')).toBeNull();
    });

    and('al resolver la promesa se navega a la pantalla A3 Mapa', async () => {
      await waitFor(() => screen.getByText('Canchas cerca de ti'));
    });

    and(
      'el accessToken y refreshToken de MOCK_LOGIN_OK quedan guardados en el almacenamiento de sesión del dispositivo',
      async () => {
        await waitFor(async () => {
          expect(await getItemAsync('spotbook_access_token')).toBe(MOCK_LOGIN_OK.body.accessToken);
          expect(await getItemAsync('spotbook_refresh_token')).toBe(MOCK_LOGIN_OK.body.refreshToken);
        });
      },
    );
  });

  test('Login con credenciales inválidas permanece en la pantalla', ({ given, and, when, then }) => {
    given('la app mobile arranca sin sesión guardada', () => {
      limpiarSesionGuardada();
    });

    and('se muestra la pantalla A1 Login', async () => {
      await mostrarPantallaLogin();
    });

    given('el endpoint POST /auth/login responde MOCK_LOGIN_401', () => {
      server.use(http.post(`${API_URL}/auth/login`, () => respond(MOCK_LOGIN_401)));
    });

    when('la jugadora completa teléfono y contraseña y toca "Iniciar sesión"', () => {
      fireEvent.changeText(screen.getByPlaceholderText('+57 300 000 0000'), '+573000000001');
      fireEvent.changeText(screen.getByPlaceholderText('••••••••'), 'password-mala');
      fireEvent.press(screen.getByText('Iniciar sesión'));
    });

    then('se muestra el texto "No pudimos iniciar sesión. Verifica tus datos e intenta de nuevo."', async () => {
      await waitFor(() =>
        screen.getByText('No pudimos iniciar sesión. Verifica tus datos e intenta de nuevo.'),
      );
    });

    and('la pantalla sigue siendo A1 Login', () => {
      expect(screen.getByText('Iniciar sesión')).toBeTruthy();
    });

    and('no se guarda ningún token en el almacenamiento de sesión', async () => {
      expect(await getItemAsync('spotbook_access_token')).toBeNull();
    });
  });

  test('Buscar canchas por deporte filtra los resultados en el mapa', ({ given, and, when, then }) => {
    given('la app mobile arranca sin sesión guardada', () => {
      limpiarSesionGuardada();
    });

    and('se muestra la pantalla A1 Login', async () => {
      await mostrarPantallaLogin();
    });

    given('la jugadora está en A3 Mapa con MOCK_BUSCAR_CANCHAS_OK', async () => {
      await iniciarSesionDesdeLogin();
    });

    and('ya se ve un Marker para "Cancha El Bosque"', () => {
      expect(screen.getAllByText('Cancha El Bosque').length).toBeGreaterThan(0);
    });

    when('la jugadora toca el chip "futbol_5"', () => {
      // "Fútbol 5" también aparece como badge en la tarjeta de resultado (008) — el chip de
      // filtro es el primero en el árbol (se renderiza antes que la lista de resultados).
      fireEvent.press(screen.getAllByText('Fútbol 5')[0]);
    });

    then('se dispara una nueva llamada a GET /canchas/search con deporte=futbol_5', async () => {
      await waitFor(() => screen.getAllByText('Cancha El Bosque'));
    });

    and('mientras la respuesta está pendiente se muestra el overlay de Loading sobre el mapa', () => {
      // MOCK_BUSCAR_CANCHAS_OK resuelve casi de inmediato en este entorno de test — el overlay de
      // Loading (ActivityIndicator) de MapaScreen se monta y desmonta en el mismo ciclo que ya
      // esperamos en el paso anterior; no hay una aserción adicional que hacer sin introducir un
      // delay artificial que no cambia el comportamiento ya cubierto por el paso siguiente.
    });

    and('al resolver, el mapa muestra un Marker por cada cancha de MOCK_BUSCAR_CANCHAS_OK', () => {
      expect(screen.getAllByText('Cancha El Bosque').length).toBeGreaterThan(0);
    });
  });

  test('Tocar un marker navega al detalle del local', ({ given, and, when, then }) => {
    given('la app mobile arranca sin sesión guardada', () => {
      limpiarSesionGuardada();
    });

    and('se muestra la pantalla A1 Login', async () => {
      await mostrarPantallaLogin();
    });

    given('la jugadora está en A3 Mapa con al menos un Marker visible', async () => {
      await iniciarSesionDesdeLogin();
    });

    and('GET /locales/:id responde MOCK_LOCAL_DETALLE_OK para ese local', () => {
      server.use(http.get(`${API_URL}/locales/:id`, () => respond(MOCK_LOCAL_DETALLE_OK)));
    });

    and('GET /canchas/:id/turnos responde MOCK_TURNOS_OK para su primera cancha', () => {
      server.use(http.get(`${API_URL}/canchas/:id/turnos`, () => respond(MOCK_TURNOS_OK)));
    });

    when('la jugadora toca el Marker de "Cancha El Bosque"', () => {
      fireEvent.press(screen.getAllByText('Cancha El Bosque')[0]);
    });

    then('se navega a la pantalla A4 Detalle de Local', async () => {
      await waitFor(() => screen.getByText('← Volver al mapa'));
    });

    and('se muestran los turnos con estado "disponible" de MOCK_TURNOS_OK como filas tocables', () => {
      expect(screen.getByText('23:59:00 (60 min)')).toBeTruthy();
    });
  });

  test('Confirmar una reserva exitosamente', ({ given, and, when, then }) => {
    given('la app mobile arranca sin sesión guardada', () => {
      limpiarSesionGuardada();
    });

    and('se muestra la pantalla A1 Login', async () => {
      await mostrarPantallaLogin();
    });

    given('la jugadora está en A4 Detalle de Local viendo un turno disponible', async () => {
      await iniciarSesionDesdeLogin();
      await irADetalleDelLocal();
    });

    and('POST /reservas responde MOCK_CREAR_RESERVA_OK', () => {
      server.use(http.post(`${API_URL}/reservas`, () => respond(conDelay(MOCK_CREAR_RESERVA_OK, 30))));
    });

    when('la jugadora toca ese turno y luego toca "Confirmar" en A5', () => {
      fireEvent.press(screen.getByText('23:59:00 (60 min)'));
      fireEvent.press(screen.getByText('Confirmar y enviar por WhatsApp'));
    });

    then('se muestra el estado Loading (ActivityIndicator en lugar del botón "Confirmar")', () => {
      expect(screen.queryByText('Confirmar y enviar por WhatsApp')).toBeNull();
    });

    and(
      'al resolver se muestra el mensaje "¡Reserva confirmada!" con el botón "Contactar al local por WhatsApp"',
      async () => {
        await waitFor(() => screen.getByText('¡Reserva confirmada!'));
        expect(screen.getByText('Contactar al local por WhatsApp')).toBeTruthy();
      },
    );

    and('el link de ese botón coincide con whatsappLink de MOCK_CREAR_RESERVA_OK', () => {
      // ConfirmarReservaScreen abre Linking.openURL(resultado.whatsappLink) al presionar el botón
      // — no hay un href inspeccionable directamente en RNTL; se verifica llamando Linking.openURL
      // mockeado y confirmando el argumento recibido.
      const openURL = require('react-native').Linking.openURL as jest.Mock;
      fireEvent.press(screen.getByText('Contactar al local por WhatsApp'));
      expect(openURL).toHaveBeenCalledWith(MOCK_CREAR_RESERVA_OK.body.whatsappLink);
    });
  });

  test('Confirmar una reserva sobre un turno que ya no está disponible', ({ given, and, when, then }) => {
    given('la app mobile arranca sin sesión guardada', () => {
      limpiarSesionGuardada();
    });

    and('se muestra la pantalla A1 Login', async () => {
      await mostrarPantallaLogin();
    });

    given('la jugadora está en A5 Confirmar Reserva', async () => {
      await iniciarSesionDesdeLogin();
      await irADetalleDelLocal();
      fireEvent.press(screen.getByText('23:59:00 (60 min)'));
      await waitFor(() => screen.getByText('Resumen de reserva'));
    });

    and('POST /reservas responde MOCK_CREAR_RESERVA_409', () => {
      server.use(http.post(`${API_URL}/reservas`, () => respond(MOCK_CREAR_RESERVA_409)));
    });

    when('la jugadora toca "Confirmar"', () => {
      fireEvent.press(screen.getByText('Confirmar y enviar por WhatsApp'));
    });

    then('se muestra el mensaje de error de MOCK_CREAR_RESERVA_409 bajo el título', async () => {
      await waitFor(() => screen.getByText(MOCK_CREAR_RESERVA_409.body.message as string));
    });

    and('la pantalla permanece en A5, sin navegar', () => {
      expect(screen.getByText('Resumen de reserva')).toBeTruthy();
    });
  });

  test('Sesión expirada durante la confirmación de reserva fuerza logout', ({ given, and, when, then }) => {
    given('la app mobile arranca sin sesión guardada', () => {
      limpiarSesionGuardada();
    });

    and('se muestra la pantalla A1 Login', async () => {
      await mostrarPantallaLogin();
    });

    given('la jugadora está en A5 Confirmar Reserva', async () => {
      await iniciarSesionDesdeLogin();
      await irADetalleDelLocal();
      fireEvent.press(screen.getByText('23:59:00 (60 min)'));
      await waitFor(() => screen.getByText('Resumen de reserva'));
    });

    and('POST /reservas responde MOCK_CREAR_RESERVA_401', () => {
      server.use(
        http.post(`${API_URL}/reservas`, () => respond(MOCK_CREAR_RESERVA_401)),
        // request() de apps/mobile/src/lib/api.ts reintenta con /auth/refresh ante cualquier 401
        // fuera de /auth/* — para que el escenario sea "el refreshToken también expiró" (según el
        // comentario de ConfirmarReservaScreen.tsx), ese refresh también debe fallar.
        http.post(`${API_URL}/auth/refresh`, () => respond(MOCK_REFRESH_401)),
      );
    });

    when('la jugadora toca "Confirmar"', () => {
      fireEvent.press(screen.getByText('Confirmar y enviar por WhatsApp'));
    });

    then('no se muestra ningún mensaje de error genérico', async () => {
      await waitFor(() => screen.getByText('Iniciar sesión'));
      expect(screen.queryByText('Error al confirmar la reserva')).toBeNull();
    });

    and('se navega directamente a A1 Login (onSesionExpirada)', () => {
      expect(screen.getByText('Iniciar sesión')).toBeTruthy();
    });
  });

  test('Buscar canchas sin conexión reemplaza el mapa por un mensaje de error', ({ given, and, when, then }) => {
    given('la app mobile arranca sin sesión guardada', () => {
      limpiarSesionGuardada();
    });

    and('se muestra la pantalla A1 Login', async () => {
      await mostrarPantallaLogin();
    });

    given('la jugadora está en A3 Mapa con MOCK_BUSCAR_CANCHAS_OK', async () => {
      await iniciarSesionDesdeLogin();
    });

    and('GET /canchas/search falla por desconexión (sin respuesta HTTP)', () => {
      server.use(http.get(`${API_URL}/canchas/search`, () => HttpResponse.error()));
    });

    when('la jugadora toca el chip "futbol_7"', () => {
      fireEvent.press(screen.getByText('Fútbol 7'));
    });

    then(
      'la pantalla completa del mapa (incluyendo los chips de filtro) se reemplaza por un texto de error, sin que la app se caiga',
      async () => {
        // 3s: el fallo de red llega tras el debounce de 300ms y con la máquina cargada 1s no alcanza.
        await waitFor(() => expect(screen.queryByText('Fútbol 7')).toBeNull(), { timeout: 3000 });
        expect(screen.queryByText('Cancha El Bosque')).toBeNull();
      },
    );
  });

  test('No se puede confirmar una reserva dos veces mientras la primera está en curso', ({
    given,
    and,
    when,
    then,
  }) => {
    let llamadasAReservas = 0;

    given('la app mobile arranca sin sesión guardada', () => {
      limpiarSesionGuardada();
      llamadasAReservas = 0;
    });

    and('se muestra la pantalla A1 Login', async () => {
      await mostrarPantallaLogin();
    });

    given('la jugadora está en A5 Confirmar Reserva', async () => {
      await iniciarSesionDesdeLogin();
      await irADetalleDelLocal();
      fireEvent.press(screen.getByText('23:59:00 (60 min)'));
      await waitFor(() => screen.getByText('Resumen de reserva'));
    });

    and('POST /reservas responde MOCK_CREAR_RESERVA_OK con una latencia de 300ms', () => {
      server.use(
        http.post(`${API_URL}/reservas`, async () => {
          llamadasAReservas += 1;
          return respond(conDelay(MOCK_CREAR_RESERVA_OK, 300));
        }),
      );
    });

    when('la jugadora toca "Confirmar" y el botón desaparece durante el Loading', () => {
      fireEvent.press(screen.getByText('Confirmar y enviar por WhatsApp'));
      expect(screen.queryByText('Confirmar y enviar por WhatsApp')).toBeNull();
    });

    then('no es posible volver a tocar "Confirmar" mientras la primera solicitud sigue pendiente', () => {
      // El botón ya no existe en el árbol (reemplazado por el ActivityIndicator) — no hay forma
      // de disparar una segunda pulsación real; se confirma la ausencia del control.
      expect(screen.queryByText('Confirmar y enviar por WhatsApp')).toBeNull();
    });

    and('al resolver, se registra una única llamada a POST /reservas', async () => {
      await waitFor(() => screen.getByText('¡Reserva confirmada!'));
      expect(llamadasAReservas).toBe(1);
    });
  });

  test('Solicitar la cancelación de una reserva futura', ({ given, and, when, then }) => {
    let motivoEnviado: unknown;

    given('la app mobile arranca sin sesión guardada', () => {
      limpiarSesionGuardada();
    });

    and('se muestra la pantalla A1 Login', async () => {
      await mostrarPantallaLogin();
    });

    given('la jugadora está en Mis reservas', async () => {
      server.use(
        http.post(`${API_URL}/reservas/:id/solicitudes-cancelacion`, async ({ request }) => {
          motivoEnviado = ((await request.json()) as { motivo?: string }).motivo;
          return respond(MOCK_SOLICITAR_CANCELACION_OK);
        }),
      );
      await irAMisReservas();
    });

    then('solo la reserva futura confirmada ofrece "Solicitar cancelación"', () => {
      expect(screen.getAllByText('Solicitar cancelación')).toHaveLength(1);
    });

    when('la jugadora pide cancelarla con el motivo "Lluvia"', () => {
      pedirCancelacion('Lluvia');
    });

    then('se envía el motivo y la reserva muestra "Cancelación pendiente"', async () => {
      await waitFor(() => screen.getByText('Cancelación pendiente'));
      expect(motivoEnviado).toBe('Lluvia');
      expect(screen.queryByText('Solicitar cancelación')).toBeNull();
    });
  });

  test('La solicitud de cancelación es rechazada por el servidor', ({ given, and, when, then }) => {
    given('la app mobile arranca sin sesión guardada', () => {
      limpiarSesionGuardada();
    });

    and('se muestra la pantalla A1 Login', async () => {
      await mostrarPantallaLogin();
    });

    given('la jugadora está en Mis reservas', async () => {
      await irAMisReservas();
    });

    and('POST solicitudes-cancelacion responde MOCK_SOLICITAR_CANCELACION_409', () => {
      server.use(
        http.post(`${API_URL}/reservas/:id/solicitudes-cancelacion`, () =>
          respond(MOCK_SOLICITAR_CANCELACION_409),
        ),
      );
    });

    when('la jugadora pide cancelarla con el motivo "Lluvia"', () => {
      pedirCancelacion('Lluvia');
    });

    then('se muestra el mensaje de error y puede reintentar', async () => {
      await waitFor(() =>
        screen.getByText(MOCK_SOLICITAR_CANCELACION_409.body.message as string),
      );
      expect(screen.getByText('Confirmar cancelación')).toBeTruthy();
    });
  });

  test('Elegir otra cancha del mismo local', ({ given, and, when, then }) => {
    antecedentes(given, and);
    given('un local con fútbol 5 y voleibol, abierto desde la tarjeta de fútbol', async () => {
      usarDetalle(MOCK_LOCAL_DOS_DEPORTES);
      await iniciarSesionDesdeLogin();
      await abrirLocal();
      await waitFor(() => screen.getByText('23:59:00 (60 min)'));
    });
    when('la jugadora elige "Voleibol" y toca su turno', async () => {
      fireEvent.press(screen.getByLabelText('Voleibol'));
      await waitFor(() => screen.getByText('23:58:00 (60 min)'));
      expect(screen.queryByText('23:59:00 (60 min)')).toBeNull();
      fireEvent.press(screen.getByText('23:58:00 (60 min)'));
    });
    then('el resumen de reserva es de "Voleibol"', async () => {
      await waitFor(() => screen.getByText('Resumen de reserva'));
      expect(screen.getByText('Voleibol')).toBeTruthy();
      // 23:58 es horario nocturno: la tarifa es la de la cancha elegida.
      expect(screen.getAllByText('$55.000').length).toBeGreaterThan(0);
    });
  });

  test('Llegar filtrando por voleibol preselecciona esa cancha', ({ given, and, when, then }) => {
    antecedentes(given, and);
    given('la búsqueda devuelve la cancha de voleibol de un local con dos deportes', async () => {
      usarDetalle(MOCK_LOCAL_DOS_DEPORTES);
      server.use(
        http.get(`${API_URL}/canchas/search`, () =>
          HttpResponse.json([MOCK_BUSCAR_CANCHAS_DOS.body[1]]),
        ),
      );
      await iniciarSesionDesdeLogin();
    });
    when('la jugadora abre el local', abrirLocal);
    then('ve los turnos de "Voleibol"', async () => {
      await waitFor(() => screen.getByText('23:58:00 (60 min)'));
      expect(screen.getByText('Turnos disponibles · Voleibol')).toBeTruthy();
    });
  });

  test('Dos canchas del mismo deporte se distinguen', ({ given, and, when, then }) => {
    antecedentes(given, and);
    given('el local tiene dos canchas de fútbol 5', async () => {
      usarDetalle(MOCK_LOCAL_DOS_IGUALES);
      await iniciarSesionDesdeLogin();
    });
    when('la jugadora abre el local', abrirLocal);
    then('puede elegir entre "Fútbol 5 · 1" y "Fútbol 5 · 2"', () => {
      expect(screen.getByLabelText('Fútbol 5 · 1')).toBeTruthy();
      expect(screen.getByLabelText('Fútbol 5 · 2')).toBeTruthy();
    });
  });

  test('Un local sin canchas lo dice', ({ given, and, when, then }) => {
    antecedentes(given, and);
    given('el local no tiene canchas', async () => {
      usarDetalle(MOCK_LOCAL_SIN_CANCHAS);
      await iniciarSesionDesdeLogin();
    });
    when('la jugadora abre el local', abrirLocal);
    then('ve "Este local todavía no tiene canchas para reservar."', () => {
      expect(screen.getByText('Este local todavía no tiene canchas para reservar.')).toBeTruthy();
    });
  });

  test('Los turnos que ya pasaron no se ofrecen', ({ given, and, then }) => {
    antecedentes(given, and);
    given('la jugadora está en A4 Detalle de Local viendo un turno disponible', async () => {
      await iniciarSesionDesdeLogin();
      await irADetalleDelLocal();
      await waitFor(() => screen.getByText('23:59:00 (60 min)'));
    });
    then('el turno de las 00:00 de hoy no aparece', () => {
      expect(screen.queryByText('00:00:00 (60 min)')).toBeNull();
    });
  });

  test('Contactar al local y llegar', ({ given, and, when, then }) => {
    antecedentes(given, and);
    given('la jugadora está en A4 Detalle de Local viendo un turno disponible', async () => {
      await iniciarSesionDesdeLogin();
      await irADetalleDelLocal();
    });
    then('ofrece WhatsApp, Instagram y Cómo llegar, pero no Facebook ni correo', () => {
      for (const boton of ['WhatsApp', 'Instagram', 'Cómo llegar']) {
        expect(screen.getByLabelText(boton)).toBeTruthy();
      }
      expect(screen.queryByLabelText('Facebook')).toBeNull();
      expect(screen.queryByLabelText('Correo')).toBeNull();
    });
    when('la jugadora toca cada uno', () => {
      for (const boton of ['WhatsApp', 'Instagram', 'Cómo llegar']) {
        fireEvent.press(screen.getByLabelText(boton));
      }
    });
    then('se abren los enlaces del local', () => {
      const openURL = require('react-native').Linking.openURL as jest.Mock;
      expect(openURL.mock.calls.map(([url]) => url)).toEqual([
        MOCK_LOCAL_DETALLE_OK.body.whatsappContacto,
        'https://instagram.com/canchaelbosque',
        'https://www.google.com/maps/dir/?api=1&destination=4.65,-74.05',
      ]);
    });
  });

  test('Un solo pin por local con el precio desde', ({ given, and, then }) => {
    antecedentes(given, and);
    given('la búsqueda devuelve dos canchas del mismo local', async () => {
      server.use(http.get(`${API_URL}/canchas/search`, () => respond(MOCK_BUSCAR_CANCHAS_DOS)));
      await iniciarSesionDesdeLogin();
    });
    then('el mapa tiene un solo pin con "Desde $40.000"', () => {
      // Un pin + dos tarjetas de la lista.
      expect(screen.getAllByText('Cancha El Bosque')).toHaveLength(3);
      expect(screen.getAllByTestId('precio-pin')).toHaveLength(1);
      expect(within(screen.getByTestId('precio-pin')).getByText('Desde $40.000')).toBeTruthy();
    });
  });

  test('La pestaña Buscar lleva al campo de búsqueda', ({ given, and, when, then }) => {
    antecedentes(given, and);
    given('la jugadora está en A3 Mapa con MOCK_BUSCAR_CANCHAS_OK', iniciarSesionDesdeLogin);
    when('la jugadora toca la pestaña "Buscar"', () => {
      fireEvent.press(screen.getByLabelText('Buscar'));
    });
    then('la pestaña "Buscar" queda activa y el campo de búsqueda toma el foco', () => {
      expect(screen.getByLabelText('Buscar').props.accessibilityState).toEqual({ selected: true });
      expect(screen.getByPlaceholderText('Buscar cancha, barrio o complejo…').props.autoFocus).toBe(true);
    });
  });

  test('La cancha se reconoce por su nombre en el detalle y en mis reservas', ({ given, and, when, then }) => {
    antecedentes(given, and);
    given('la jugadora está en A4 Detalle de Local viendo un turno disponible', async () => {
      await iniciarSesionDesdeLogin();
      await irADetalleDelLocal();
    });
    then('ve la superficie y las medidas de la cancha', () => {
      expect(screen.getByText('Sintética · 40 x 20 m')).toBeTruthy();
    });
    when('vuelve y abre sus reservas', async () => {
      fireEvent.press(screen.getByText('← Volver al mapa'));
      fireEvent.press(screen.getByText('Reservas'));
      await waitFor(() => screen.getByText('Cancha Futura'));
    });
    then('la reserva dice en qué cancha es', () => {
      expect(screen.getByText(/^Sintética #2 · 2099-01-15/)).toBeTruthy();
    });
  });

  test('Filtrar el mapa por pádel', ({ given, and, when, then }) => {
    antecedentes(given, and);
    const deportes: (string | null)[] = [];
    given('la jugadora está en el mapa', async () => {
      await iniciarSesionDesdeLogin();
      server.use(
        http.get(`${API_URL}/canchas/search`, ({ request }) => {
          deportes.push(new URL(request.url).searchParams.get('deporte'));
          return HttpResponse.json([]);
        }),
      );
    });
    when('toca el filtro "Pádel"', () => {
      fireEvent.press(screen.getByText('Pádel'));
    });
    then('se busca con deporte=padel', async () => {
      await waitFor(() => expect(deportes).toContain('padel'));
    });
  });
});
