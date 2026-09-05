import { createBdd } from 'playwright-bdd';
import { http, HttpResponse } from 'msw';
import {
  conDelay,
  respond,
  MOCK_LOGIN_OK_PROPIETARIO,
  MOCK_LOGIN_OK_SUPERADMIN,
  MOCK_MIS_LOCALES_EMPTY,
  MOCK_MIS_LOCALES_OK,
  MOCK_TURNOS_PROPIETARIO_OK,
  MOCK_BLOQUEAR_OK,
  MOCK_BLOQUEAR_409,
  MOCK_LIBERAR_OK,
  MOCK_LIBERAR_409,
  MOCK_METRICAS_ENLACE_OK,
  MOCK_TURNOS_400,
  MOCK_CANCHAS_LOCAL_403,
  MOCK_DASHBOARD_OK,
} from '@spotbook/test-fixtures';
import { test } from '../fixtures';

const { Given, When, Then } = createBdd(test);

const API_URL = 'http://localhost:3001';
const LOCAL_ID = '1a000000-0000-0000-0000-000000000001';
const CANCHA_ID = 'c1a00000-0000-0000-0000-000000000001';
const TURNOS_URL = `/propietario/locales/${LOCAL_ID}/canchas/${CANCHA_ID}/turnos`;

/**
 * Cucumber Expressions interpreta "/", "(", ")" y "{...}" como sintaxis propia — casi todos los
 * pasos de este archivo los contienen de forma literal (rutas, paréntesis en español). Se
 * matchean como RegExp exacta en vez de como Cucumber Expression para evitar ese conflicto.
 */
function exact(texto: string): RegExp {
  const escapado = texto.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return new RegExp(`^${escapado}$`);
}

async function iniciarSesionPropietario(page: import('@playwright/test').Page) {
  await page.evaluate(
    (token) => window.localStorage.setItem('spotbook_access_token', token),
    MOCK_LOGIN_OK_PROPIETARIO.body.accessToken,
  );
}

Given(exact('el navegador no tiene un accessToken guardado en localStorage'), async () => {
  // Cada test de Playwright arranca con un contexto de navegador nuevo y aislado — el
  // localStorage ya está vacío por defecto, sin necesidad de limpiarlo explícitamente.
});

Given(exact('se visita "/login"'), async ({ page }) => {
  await page.goto('/login');
});

Given(
  exact('POST /auth/login responde MOCK_LOGIN_OK con usuario.rol = "propietario"'),
  async ({ worker }) => {
    worker.use(http.post(`${API_URL}/auth/login`, () => respond(conDelay(MOCK_LOGIN_OK_PROPIETARIO, 150))));
  },
);

When(exact('el propietario completa el formulario y envía'), async ({ page }) => {
  await page.getByPlaceholder('Teléfono o email').fill('+573000000002');
  await page.getByPlaceholder('Contraseña').fill('password123');
  await page.getByRole('button', { name: /Ingresar/ }).click();
});

Then(exact('el botón muestra el texto "Ingresando..." y queda deshabilitado'), async ({ page }) => {
  await test.expect(page.getByRole('button', { name: 'Ingresando...' })).toBeDisabled();
});

Then(exact('al resolver, el navegador redirige a "/propietario/locales"'), async ({ page }) => {
  await page.waitForURL('**/propietario/locales');
});

Then(
  exact('accessToken queda guardado en localStorage bajo la clave "spotbook_access_token"'),
  async ({ page }) => {
    const token = await page.evaluate(() => window.localStorage.getItem('spotbook_access_token'));
    test.expect(token).toBe(MOCK_LOGIN_OK_PROPIETARIO.body.accessToken);
  },
);

Given(
  exact('POST /auth/login responde MOCK_LOGIN_OK con usuario.rol = "superadmin"'),
  async ({ worker }) => {
    worker.use(http.post(`${API_URL}/auth/login`, () => respond(MOCK_LOGIN_OK_SUPERADMIN)));
  },
);

When(exact('el usuario completa el formulario y envía'), async ({ page }) => {
  await page.getByPlaceholder('Teléfono o email').fill('+573000000003');
  await page.getByPlaceholder('Contraseña').fill('password123');
  await page.getByRole('button', { name: /Ingresar/ }).click();
});

Then(
  exact('el navegador redirige a "/admin/locales" en lugar de "/propietario/locales"'),
  async ({ page }) => {
    await page.waitForURL('**/admin/locales');
  },
);

Given(exact('una sesión de propietario válida'), async ({ page }) => {
  await iniciarSesionPropietario(page);
});

Given(exact('GET /locales/me responde MOCK_MIS_LOCALES_EMPTY'), async ({ page, worker }) => {
  await iniciarSesionPropietario(page);
  worker.use(http.get(`${API_URL}/locales/me`, () => respond(MOCK_MIS_LOCALES_EMPTY)));
});

When(exact('se visita "/propietario/locales"'), async ({ page }) => {
  await iniciarSesionPropietario(page);
  await page.goto('/propietario/locales');
});

Then(exact('se muestra el texto "Todavía no tienes locales registrados."'), async ({ page }) => {
  await test.expect(page.getByText('Todavía no tienes locales registrados.')).toBeVisible();
});

Then(
  exact('el link "Enlace y QR →" no se muestra para ningún local (no hay ninguno)'),
  async ({ page }) => {
    await test.expect(page.getByText('Enlace y QR →')).toHaveCount(0);
  },
);

Given(
  exact('GET /locales/me responde MOCK_MIS_LOCALES_OK (un local "aprobado" y otro "pendiente")'),
  async ({ page, worker }) => {
    await iniciarSesionPropietario(page);
    worker.use(http.get(`${API_URL}/locales/me`, () => respond(MOCK_MIS_LOCALES_OK)));
  },
);

Then(exact('la tarjeta del local "aprobado" muestra el link "Enlace y QR →"'), async ({ page }) => {
  const tarjetaAprobada = page.locator('li').filter({ hasText: MOCK_MIS_LOCALES_OK.body[0].nombre });
  await test.expect(tarjetaAprobada.getByText('Enlace y QR →')).toBeVisible();
});

Then(exact('la tarjeta del local "pendiente" no muestra ese link'), async ({ page }) => {
  const tarjetaPendiente = page.locator('li').filter({ hasText: MOCK_MIS_LOCALES_OK.body[1].nombre });
  await test.expect(tarjetaPendiente.getByText('Enlace y QR →')).toHaveCount(0);
});

Given(
  exact('una sesión de propietario válida en "/propietario/locales/:id/canchas/:canchaId/turnos"'),
  async ({ page }) => {
    await iniciarSesionPropietario(page);
    await page.goto(TURNOS_URL);
  },
);

Given(exact('GET /canchas/:canchaId/turnos responde MOCK_TURNOS_PROPIETARIO_OK'), async ({ worker }) => {
  worker.use(http.get(`${API_URL}/canchas/:id/turnos`, () => respond(MOCK_TURNOS_PROPIETARIO_OK)));
});

When(exact('la página termina de cargar'), async ({ page }) => {
  await test.expect(page.getByText('Cargando...')).toHaveCount(0);
});

Then(
  exact('se muestran 3 turnos con sus 3 estilos distintos (disponible/reservado/bloqueado)'),
  async ({ page }) => {
    await test.expect(page.getByText('Disponible', { exact: true })).toBeVisible();
    await test.expect(page.getByText('Reservado', { exact: true })).toBeVisible();
    await test.expect(page.getByText('Bloqueado', { exact: true })).toBeVisible();
  },
);

Then(exact('el turno bloqueado muestra el texto "Mantenimiento" como motivoBloqueo'), async ({ page }) => {
  await test.expect(page.getByText('Mantenimiento')).toBeVisible();
});

Then(exact('solo el turno bloqueado muestra el botón "Liberar"'), async ({ page }) => {
  await test.expect(page.getByRole('button', { name: 'Liberar' })).toHaveCount(1);
});

Given(exact('la grilla de turnos muestra un turno "disponible" a las 08:00'), async ({ page }) => {
  await iniciarSesionPropietario(page);
  await page.goto(TURNOS_URL);
  await test.expect(page.getByText('08:00', { exact: true })).toBeVisible();
});

Given(exact('POST /canchas/:id/turnos/bloqueo responde MOCK_BLOQUEAR_OK'), async ({ worker }) => {
  worker.use(http.post(`${API_URL}/canchas/:id/turnos/bloqueo`, () => respond(MOCK_BLOQUEAR_OK)));
});

When(exact('el propietario toca el turno de las 08:00'), async ({ page }) => {
  await page.getByText('08:00', { exact: true }).click();
});

Then(
  exact('se abre el modal "Bloquear horario manualmente" con la fecha y hora del turno'),
  async ({ page }) => {
    await test.expect(page.getByRole('heading', { name: 'Bloquear horario manualmente' })).toBeVisible();
    await test.expect(page.getByText('08:00', { exact: false })).not.toHaveCount(0);
  },
);

When(
  exact('el propietario toca el chip "Mantenimiento" y luego el botón "Bloquear"'),
  async ({ page, worker }) => {
    // A partir de acá, la grilla debe reflejar el turno de las 08:00 como bloqueado en su
    // próximo refetch (tras el POST exitoso) — el mock es sin estado, así que se reemplaza la
    // respuesta de la lista para simular la mutación real del backend.
    const turnosConBloqueo = MOCK_TURNOS_PROPIETARIO_OK.body.map((t) =>
      t.horaInicio === '08:00:00' ? { ...t, estado: 'bloqueado' as const, motivoBloqueo: 'Mantenimiento' } : t,
    );
    worker.use(
      http.get(`${API_URL}/canchas/:id/turnos`, () => HttpResponse.json(turnosConBloqueo, { status: 200 })),
    );
    await page.getByRole('button', { name: 'Mantenimiento' }).click();
    await page.getByRole('button', { name: 'Bloquear' }).click();
  },
);

Then(exact('el modal se cierra'), async ({ page }) => {
  await test.expect(page.getByRole('heading', { name: 'Bloquear horario manualmente' })).toHaveCount(0);
});

Then(
  exact('se vuelve a pedir GET /canchas/:id/turnos, ahora reflejando el turno como bloqueado'),
  async ({ page }) => {
    // El turno de las 10:00 del fixture base ya viene bloqueado con el mismo motivo — puede haber
    // más de un "Mantenimiento" visible; alcanza con que el nuevo (08:00) también lo muestre.
    await test.expect(page.getByText('Mantenimiento').first()).toBeVisible();
    await test.expect(page.getByText('Mantenimiento')).toHaveCount(2);
  },
);

Given(exact('el modal "Bloquear horario manualmente" está abierto para un turno'), async ({ page }) => {
  await iniciarSesionPropietario(page);
  await page.goto(TURNOS_URL);
  await page.getByText('08:00', { exact: true }).click();
  await test.expect(page.getByRole('heading', { name: 'Bloquear horario manualmente' })).toBeVisible();
});

Given(exact('POST /canchas/:id/turnos/bloqueo responde MOCK_BLOQUEAR_409'), async ({ worker }) => {
  worker.use(http.post(`${API_URL}/canchas/:id/turnos/bloqueo`, () => respond(MOCK_BLOQUEAR_409)));
});

When(exact('el propietario toca "Bloquear"'), async ({ page }) => {
  await page.getByRole('button', { name: 'Bloquear' }).click();
});

Then(
  exact('se muestra el mensaje de error de MOCK_BLOQUEAR_409 bajo el selector de fecha'),
  async ({ page }) => {
    await test.expect(page.getByText(MOCK_BLOQUEAR_409.body.message as string)).toBeVisible();
  },
);

Then(exact('el modal permanece abierto, sin perder el motivo ya escrito'), async ({ page }) => {
  await test.expect(page.getByRole('heading', { name: 'Bloquear horario manualmente' })).toBeVisible();
});

Given(exact('la grilla muestra un turno "bloqueado"'), async ({ page }) => {
  await iniciarSesionPropietario(page);
  await page.goto(TURNOS_URL);
  await test.expect(page.getByText('Bloqueado', { exact: true })).toBeVisible();
});

Given(exact('DELETE /canchas/:id/turnos/:turnoId/bloqueo responde MOCK_LIBERAR_OK'), async ({ worker }) => {
  worker.use(http.delete(`${API_URL}/canchas/:id/turnos/:turnoId/bloqueo`, () => respond(MOCK_LIBERAR_OK)));
});

When(exact('el propietario toca "Liberar" sobre ese turno'), async ({ page, worker }) => {
  const turnosLiberados = MOCK_TURNOS_PROPIETARIO_OK.body.map((t) =>
    t.horaInicio === '10:00:00' ? { ...t, estado: 'disponible' as const, motivoBloqueo: null } : t,
  );
  worker.use(
    http.get(`${API_URL}/canchas/:id/turnos`, () => HttpResponse.json(turnosLiberados, { status: 200 })),
  );
  await page.getByRole('button', { name: 'Liberar' }).click();
});

Then(exact('se vuelve a pedir GET /canchas/:id/turnos'), async ({ page }) => {
  await test.expect(page.getByRole('button', { name: 'Liberar' })).toHaveCount(0);
});

Then(exact('el turno pasa a mostrarse con el estilo de "disponible"'), async ({ page }) => {
  await test.expect(page.getByText('10:00', { exact: true })).toBeVisible();
  await test.expect(page.getByRole('button', { name: 'Liberar' })).toHaveCount(0);
});

Given(exact('una sesión de propietario válida en "/propietario/locales/:id/enlace"'), async ({ page }) => {
  await iniciarSesionPropietario(page);
  await page.goto(`/propietario/locales/${LOCAL_ID}/enlace`);
});

Given(exact('GET /locales/:id/metricas-enlace responde MOCK_METRICAS_ENLACE_OK'), async ({ worker }) => {
  worker.use(http.get(`${API_URL}/locales/:id/metricas-enlace`, () => respond(MOCK_METRICAS_ENLACE_OK)));
});

Then(exact('el input de enlace muestra "http://localhost:3000/local/:id"'), async ({ page }) => {
  await test.expect(page.locator('input[readonly]')).toHaveValue(`http://localhost:3000/local/${LOCAL_ID}`);
});

Then(
  exact('el <canvas> contiene un QR generado a partir de ese mismo enlace (sin llamada de red adicional)'),
  async ({ page }) => {
    await test.expect(page.locator('canvas')).toBeVisible();
  },
);

Then(exact('el panel de desempeño muestra "42" visitas y "7" reservas atribuidas'), async ({ page }) => {
  await test.expect(page.getByText('42', { exact: true })).toBeVisible();
  await test.expect(page.getByText('7', { exact: true })).toBeVisible();
});

When(exact('el propietario toca "Copiar"'), async ({ page }) => {
  await page.getByRole('button', { name: 'Copiar' }).click();
});

Then(exact('el texto del botón cambia temporalmente a "Copiado"'), async ({ page }) => {
  await test.expect(page.getByRole('button', { name: 'Copiado' })).toBeVisible();
});

Given(exact('GET /canchas/:canchaId/turnos responde MOCK_TURNOS_400'), async ({ worker }) => {
  worker.use(http.get(`${API_URL}/canchas/:id/turnos`, () => respond(MOCK_TURNOS_400)));
});

When(exact('se visita "/propietario/locales/:id/canchas/:canchaId/turnos"'), async ({ page }) => {
  await page.goto(TURNOS_URL);
});

Then(
  exact('se muestra el mensaje de error de MOCK_TURNOS_400 en vez de la grilla de turnos'),
  async ({ page }) => {
    // apps/web/src/lib/api.ts solo extrae body.message cuando es string u {message: string};
    // como MOCK_TURNOS_400.body.message es un array (formato real de ZodValidationPipe), cae al
    // fallback `Error ${status}` — comportamiento real verificado, no lo que se esperaría a
    // primera vista del contenido literal de la fixture.
    await test.expect(page.getByText(`Error ${MOCK_TURNOS_400.status}`)).toBeVisible();
  },
);

Given(exact('GET /locales/:id/canchas responde MOCK_CANCHAS_LOCAL_403'), async ({ worker }) => {
  worker.use(http.get(`${API_URL}/locales/:id/canchas`, () => respond(MOCK_CANCHAS_LOCAL_403)));
});

When(exact('se visita "/propietario/locales/:id/canchas"'), async ({ page }) => {
  await iniciarSesionPropietario(page);
  await page.goto(`/propietario/locales/${LOCAL_ID}/canchas`);
});

Then(
  exact('se muestra el mensaje de error de MOCK_CANCHAS_LOCAL_403 en vez de la lista de canchas'),
  async ({ page }) => {
    await test.expect(page.getByText(MOCK_CANCHAS_LOCAL_403.body.message as string)).toBeVisible();
  },
);

Given(exact('DELETE /canchas/:id/turnos/:turnoId/bloqueo responde MOCK_LIBERAR_409'), async ({ worker }) => {
  worker.use(http.delete(`${API_URL}/canchas/:id/turnos/:turnoId/bloqueo`, () => respond(MOCK_LIBERAR_409)));
});

Then(exact('se muestra el mensaje de error de MOCK_LIBERAR_409'), async ({ page }) => {
  await test.expect(page.getByText(MOCK_LIBERAR_409.body.message as string)).toBeVisible();
});

Then(
  exact('el turno sigue mostrándose como "bloqueado" porque no hubo un refetch exitoso'),
  async ({ page }) => {
    await test.expect(page.getByRole('button', { name: 'Liberar' })).toBeVisible();
  },
);

Given(exact('GET /propietario/dashboard responde MOCK_DASHBOARD_OK'), async ({ worker }) => {
  worker.use(http.get(`${API_URL}/propietario/dashboard`, () => respond(MOCK_DASHBOARD_OK)));
});

When(exact('se visita "/propietario/dashboard"'), async ({ page }) => {
  await iniciarSesionPropietario(page);
  await page.goto('/propietario/dashboard');
});

Then(
  exact(
    'se muestran las 3 tarjetas de Reservas hoy, Ocupación hoy e Ingresos estimados hoy con los valores de MOCK_DASHBOARD_OK',
  ),
  async ({ page }) => {
    await test.expect(page.getByText('Reservas hoy')).toBeVisible();
    await test.expect(page.getByText('Ocupación hoy')).toBeVisible();
    await test.expect(page.getByText('Ingresos estimados hoy')).toBeVisible();
    await test.expect(
      page.getByText(`${MOCK_DASHBOARD_OK.body.turnosReservadosHoy}/${MOCK_DASHBOARD_OK.body.turnosTotalHoy}`),
    ).toBeVisible();
  },
);
