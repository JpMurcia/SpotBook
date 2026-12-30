import { createBdd } from 'playwright-bdd';
import { http, HttpResponse } from 'msw';
import { respond, MOCK_LOGIN_OK, MOCK_LOGIN_OK_PROPIETARIO, MOCK_MIS_LOCALES_OK } from '@spotbook/test-fixtures';
import { test } from '../fixtures';

const { Given, When, Then } = createBdd(test);

const API_URL = 'http://localhost:3001';
const LOCAL_ID = '1a000000-0000-0000-0000-000000000001';

let registros: unknown[] = [];

When(/^abre la ruta "(.*)"$/, async ({ page }, ruta: string) => {
  await page.goto(ruta);
});

Then(/^termina en la ruta "(.*)"$/, async ({ page }, ruta: string) => {
  await test.expect(page).toHaveURL(ruta);
});

Then(/^termina en "\/login" y no queda nada de la sesión$/, async ({ page }) => {
  await test.expect(page).toHaveURL('/login');
  const guardado = await page.evaluate(() => Object.keys(window.localStorage));
  test.expect(guardado.filter((k) => k.startsWith('spotbook_'))).toEqual([]);
});

Then(/^el menú muestra quién está conectado$/, async ({ page }) => {
  await test.expect(page.getByText('Andrés Gómez')).toBeVisible();
});

When(/^cierra la sesión$/, async ({ page }) => {
  await page.getByRole('button', { name: 'Cerrar sesión' }).click();
});

const soloConTokenNuevo = http.get(`${API_URL}/locales/me`, ({ request }) =>
  request.headers.get('authorization') === 'Bearer token-nuevo'
    ? respond(MOCK_MIS_LOCALES_OK)
    : HttpResponse.json({ message: 'Unauthorized' }, { status: 401 }),
);

Given(/^el token de acceso venció y la renovación funciona$/, async ({ worker }) => {
  worker.use(
    soloConTokenNuevo,
    http.post(`${API_URL}/auth/refresh`, () =>
      HttpResponse.json({ accessToken: 'token-nuevo' }, { status: 201 }),
    ),
  );
});

Given(/^el token de acceso venció y la renovación falla$/, async ({ worker }) => {
  worker.use(
    soloConTokenNuevo,
    http.post(`${API_URL}/auth/refresh`, () =>
      HttpResponse.json({ message: 'Refresh token inválido o expirado' }, { status: 401 }),
    ),
  );
});

Then(/^ve sus locales y queda guardado el token nuevo$/, async ({ page }) => {
  await test.expect(page.getByText('Cancha El Bosque')).toBeVisible();
  const token = await page.evaluate(() => window.localStorage.getItem('spotbook_access_token'));
  test.expect(token).toBe('token-nuevo');
});

Given(/^el login responde con una cuenta de jugador$/, async ({ worker }) => {
  worker.use(http.post(`${API_URL}/auth/login`, () => respond(MOCK_LOGIN_OK)));
});

When(/^envía el formulario de ingreso$/, async ({ page }) => {
  await page.getByPlaceholder('Teléfono o email').fill('+573000000001');
  await page.getByPlaceholder('Contraseña').fill('password123');
  await page.getByRole('button', { name: 'Ingresar' }).click();
});

Then(/^ve "(.*)"$/, async ({ page }, texto: string) => {
  await test.expect(page.getByText(texto)).toBeVisible();
});

Given(/^el registro funciona$/, async ({ worker }) => {
  registros = [];
  worker.use(
    http.post(`${API_URL}/auth/register`, async ({ request }) => {
      registros.push(await request.json());
      return HttpResponse.json(MOCK_LOGIN_OK_PROPIETARIO.body, { status: 201 });
    }),
  );
});

Given(/^el registro responde que ya existe$/, async ({ worker }) => {
  worker.use(
    http.post(`${API_URL}/auth/register`, () =>
      HttpResponse.json({ message: 'El teléfono o email ya está registrado' }, { status: 409 }),
    ),
  );
});

async function completarRegistro(page: import('@playwright/test').Page) {
  await page.getByLabel('Nombre completo').fill('Dueña Nueva');
  await page.getByLabel('Teléfono').fill('+573001112233');
  await page.getByLabel('Contraseña').fill('password123');
  await page.getByRole('button', { name: 'Crear cuenta' }).click();
}

When(/^entra a "Registrar mi local" y completa sus datos$/, async ({ page }) => {
  await page.getByRole('link', { name: 'Registrar mi local' }).click();
  await test.expect(page).toHaveURL('/registro');
  await completarRegistro(page);
});

When(/^completa sus datos de registro$/, async ({ page }) => {
  await completarRegistro(page);
});

Then(/^se crea una cuenta de propietario y llega a "Nuevo local"$/, async ({ page }) => {
  await test.expect(page).toHaveURL('/propietario/locales/nuevo');
  await test.expect(page.getByRole('heading', { name: 'Nuevo local' })).toBeVisible();
  test.expect(registros).toEqual([
    { nombre: 'Dueña Nueva', telefono: '+573001112233', password: 'password123', rol: 'propietario' },
  ]);
});

Given(/^una pantalla de 375 píxeles de ancho$/, async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
});

Then(/^el menú está plegado y se abre con su botón$/, async ({ page }) => {
  const enlace = page.getByRole('link', { name: 'Solicitudes' });
  await test.expect(enlace).toBeHidden();
  await page.getByRole('button', { name: 'Abrir menú' }).click();
  await test.expect(enlace).toBeVisible();
  await enlace.click();
  await test.expect(page).toHaveURL('/propietario/solicitudes');
  // Al navegar el menú se vuelve a plegar.
  await test.expect(enlace).toBeHidden();
});

Then(/^ninguna pantalla del panel se desplaza en horizontal$/, async ({ page }) => {
  const rutas = [
    '/propietario/dashboard',
    '/propietario/locales',
    '/propietario/reservas',
    '/propietario/solicitudes',
    '/propietario/locales/nuevo',
    `/propietario/locales/${LOCAL_ID}/editar`,
    `/propietario/locales/${LOCAL_ID}/canchas`,
    `/propietario/locales/${LOCAL_ID}/enlace`,
  ];
  for (const ruta of rutas) {
    await page.goto(ruta);
    await test.expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    await test.expect(page.getByText('Cargando...')).toHaveCount(0);
    const ancho = await page.evaluate(() => document.documentElement.scrollWidth);
    test.expect(ancho, ruta).toBeLessThanOrEqual(375);
  }
});

const LARGO = 'Complejo Deportivo Municipal de Florencia';

Given(/^una sesión de superadmin con datos en sus tablas$/, async ({ page, worker }) => {
  const fila = {
    id: LOCAL_ID,
    nombre: 'María Fernanda Rodríguez Castañeda',
    telefono: '+573000000000',
    email: 'maria.fernanda.rodriguez@example.com',
    createdAt: '2026-01-01T00:00:00.000Z',
    totalLocales: 1,
    totalCanchas: 2,
    totalReservas: 3,
  };
  const local = {
    id: LOCAL_ID,
    propietarioId: LOCAL_ID,
    propietarioNombre: fila.nombre,
    nombre: LARGO,
    direccionTexto: 'Carrera 11 # 15-30, barrio La Estrella',
    estadoAprobacion: 'pendiente',
    lat: 1.6,
    lng: -75.6,
    createdAt: fila.createdAt,
  };
  worker.use(
    http.get(`${API_URL}/admin/analiticas`, () =>
      HttpResponse.json({ totalReservas: 1200, localesActivos: 40, localesPendientes: 7 }),
    ),
    http.get(`${API_URL}/admin/propietarios`, () => HttpResponse.json([fila])),
    http.get(`${API_URL}/admin/locales`, () => HttpResponse.json([local])),
    http.get(`${API_URL}/admin/reservas`, () =>
      HttpResponse.json([
        {
          id: LOCAL_ID,
          estado: 'confirmada',
          fecha: '2026-09-04',
          horaInicio: '18:00',
          localId: LOCAL_ID,
          localNombre: LARGO,
          tipoDeporte: 'futbol_11',
          jugadorNombre: fila.nombre,
          jugadorTelefono: fila.telefono,
          propietarioId: LOCAL_ID,
          propietarioNombre: fila.nombre,
        },
      ]),
    ),
  );
  await page.evaluate(() => {
    localStorage.setItem('spotbook_access_token', 'mock.access.token.superadmin');
    localStorage.setItem('spotbook_usuario', JSON.stringify({ nombre: 'Admin', rol: 'superadmin' }));
  });
});

Then(/^ninguna pantalla de administración se desplaza en horizontal$/, async ({ page }) => {
  for (const ruta of ['/admin/analiticas', '/admin/propietarios', '/admin/locales', '/admin/reservas']) {
    await page.goto(ruta);
    await test.expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    await test.expect(page.getByText('Cargando...')).toHaveCount(0);
    const ancho = await page.evaluate(() => document.documentElement.scrollWidth);
    test.expect(ancho, ruta).toBeLessThanOrEqual(375);
  }
});
