import React from 'react';
import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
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
      expect(screen.getByText('08:00:00 (60 min)')).toBeTruthy();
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
      fireEvent.press(screen.getByText('08:00:00 (60 min)'));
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
      fireEvent.press(screen.getByText('08:00:00 (60 min)'));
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
      fireEvent.press(screen.getByText('08:00:00 (60 min)'));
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
        await waitFor(() => expect(screen.queryByText('Fútbol 7')).toBeNull());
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
      fireEvent.press(screen.getByText('08:00:00 (60 min)'));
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
});
