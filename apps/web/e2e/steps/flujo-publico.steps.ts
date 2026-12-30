import { createBdd } from 'playwright-bdd';
import { http, HttpResponse } from 'msw';
import {
  respond,
  MOCK_LOCAL_DETALLE_OK,
  MOCK_LOCAL_DETALLE_404,
  MOCK_LOCAL_DETALLE_500,
  MOCK_TURNOS_OK,
} from '@spotbook/test-fixtures';
import { test } from '../fixtures';

const { Given, When, Then } = createBdd(test);

const API_URL = 'http://localhost:3001';
const LOCAL_ID = MOCK_LOCAL_DETALLE_OK.body.id;

/** Ver flujo-propietario.steps.ts — evita el parseo de "/", "(", ")" como Cucumber Expression. */
function exact(texto: string): RegExp {
  const escapado = texto.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return new RegExp(`^${escapado}$`);
}

Given(exact('GET /locales/:id responde MOCK_LOCAL_DETALLE_OK'), async ({ worker }) => {
  worker.use(http.get(`${API_URL}/locales/:id`, () => respond(MOCK_LOCAL_DETALLE_OK)));
});

Given(exact('GET /canchas/:id/turnos responde MOCK_TURNOS_OK para cada cancha del local'), async ({ worker }) => {
  worker.use(http.get(`${API_URL}/canchas/:id/turnos`, () => respond(MOCK_TURNOS_OK)));
});

When(exact('se visita "/local/:id" sin ningún token en localStorage'), async ({ page }) => {
  await page.goto(`/local/${LOCAL_ID}`);
});

Then(exact('se muestra el nombre, dirección, fotos y chips de servicios del local'), async ({ page }) => {
  await test.expect(page.getByRole('heading', { name: MOCK_LOCAL_DETALLE_OK.body.nombre })).toBeVisible();
  await test.expect(page.getByText(MOCK_LOCAL_DETALLE_OK.body.direccionTexto)).toBeVisible();
  await test.expect(page.getByText('Iluminación nocturna')).toBeVisible();
  await test.expect(page.getByText('Parqueadero')).toBeVisible();
});

Then(
  exact('se muestra el botón "Contactar por WhatsApp" enlazando a whatsappContacto'),
  async ({ page }) => {
    const link = page.getByRole('link', { name: 'Contactar por WhatsApp' });
    await test.expect(link).toBeVisible();
    await test.expect(link).toHaveAttribute('href', MOCK_LOCAL_DETALLE_OK.body.whatsappContacto);
  },
);

Then(
  exact('se muestra el horario "23:59" como disponible para la cancha correspondiente'),
  async ({ page }) => {
    await test.expect(page.getByText('23:59', { exact: true })).toBeVisible();
  },
);

Then(exact('no se ofrece el horario "00:00", que ya pasó'), async ({ page }) => {
  await test.expect(page.getByText('00:00', { exact: true })).toHaveCount(0);
});

Given(exact('POST /locales/:id/visitas responde con un error 500 simulado'), async ({ worker }) => {
  worker.use(
    http.post(`${API_URL}/locales/:id/visitas`, () =>
      HttpResponse.json({ statusCode: 500, message: 'Internal server error', error: 'Internal Server Error' }, { status: 500 }),
    ),
  );
});

When(exact('se visita "/local/:id"'), async ({ page }) => {
  await page.goto(`/local/${LOCAL_ID}`);
});

Then(exact('la página igual termina de renderizar el detalle del local con éxito'), async ({ page }) => {
  await test.expect(page.getByRole('heading', { name: MOCK_LOCAL_DETALLE_OK.body.nombre })).toBeVisible();
});

Then(
  exact('no se muestra ningún mensaje de error relacionado con el registro de la visita'),
  async ({ page }) => {
    await test.expect(page.getByText('Local no encontrado')).toHaveCount(0);
  },
);

Given(exact('GET /locales/:id responde MOCK_LOCAL_DETALLE_404'), async ({ worker }) => {
  worker.use(http.get(`${API_URL}/locales/:id`, () => respond(MOCK_LOCAL_DETALLE_404)));
});

When(exact('se visita "/local/:id-invalido"'), async ({ page }) => {
  await page.goto('/local/id-invalido');
});

Then(exact('se muestra el título "Local no encontrado"'), async ({ page }) => {
  await test.expect(page.getByRole('heading', { name: 'Local no encontrado' })).toBeVisible();
});

Then(
  exact('se muestra el texto "Este enlace no corresponde a un local disponible en SpotBook."'),
  async ({ page }) => {
    await test.expect(page.getByText('Este enlace no corresponde a un local disponible en SpotBook.')).toBeVisible();
  },
);

Given(exact('GET /locales/:id responde MOCK_LOCAL_DETALLE_OK con una única cancha'), async ({ worker }) => {
  // MOCK_LOCAL_DETALLE_OK ya modela un único elemento en `canchas` (spec.md §2.4) — no hace falta
  // una fixture distinta, solo reafirmar el handler por defecto.
  worker.use(http.get(`${API_URL}/locales/:id`, () => respond(MOCK_LOCAL_DETALLE_OK)));
});

Given(
  exact('GET /canchas/:id/turnos para esa cancha responde con un array vacío (todos ocupados o sin configurar)'),
  async ({ worker }) => {
    worker.use(http.get(`${API_URL}/canchas/:id/turnos`, () => HttpResponse.json([], { status: 200 })));
  },
);

Then(exact('bajo el nombre de esa cancha se muestra "Sin horarios disponibles hoy."'), async ({ page }) => {
  await test.expect(page.getByText('Sin horarios disponibles hoy.')).toBeVisible();
});

Given(exact('GET /locales/:id responde MOCK_LOCAL_DETALLE_500'), async ({ worker }) => {
  worker.use(http.get(`${API_URL}/locales/:id`, () => respond(MOCK_LOCAL_DETALLE_500)));
});

Then(exact('la cancha muestra su superficie y medidas'), async ({ page }) => {
  await test.expect(page.getByText('Sintética · 40 x 20 m')).toBeVisible();
});
