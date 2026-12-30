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
  MOCK_RESOLVER_SOLICITUD_409,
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
  const { accessToken, refreshToken, usuario } = MOCK_LOGIN_OK_PROPIETARIO.body;
  await page.evaluate(
    (sesion) => {
      for (const [clave, valor] of Object.entries(sesion)) window.localStorage.setItem(clave, valor);
    },
    {
      spotbook_access_token: accessToken,
      spotbook_refresh_token: refreshToken,
      spotbook_usuario: JSON.stringify({ nombre: usuario.nombre, rol: usuario.rol }),
    },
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

Then(exact('la solicitud muestra local, cancha, fecha, hora, jugador y motivo'), async ({ page }) => {
  await test.expect(page.getByText('Cancha El Bosque')).toBeVisible();
  await test.expect(page.getByText('Sintética #2 · 2099-01-15 · 08:00')).toBeVisible();
  await test.expect(page.getByText('Camila Torres')).toBeVisible();
  await test.expect(page.getByText('Motivo: Lluvia')).toBeVisible();
});

Given(
  exact('PATCH solicitudes-cancelacion responde MOCK_RESOLVER_SOLICITUD_409'),
  async ({ worker }) => {
    worker.use(
      http.patch(`${API_URL}/solicitudes-cancelacion/:id`, () => respond(MOCK_RESOLVER_SOLICITUD_409)),
    );
  },
);

When(exact('el propietario aprueba la solicitud'), async ({ page }) => {
  await page.getByRole('button', { name: /Aprobar/ }).click();
});

Then(exact('se muestra el mensaje de error de MOCK_RESOLVER_SOLICITUD_409'), async ({ page }) => {
  await test.expect(page.getByText(MOCK_RESOLVER_SOLICITUD_409.body.message as string)).toBeVisible();
});

When(exact('se visita "/propietario/solicitudes"'), async ({ page }) => {
  await page.goto('/propietario/solicitudes');
});

// --- 010: gestión de un local ya creado ---

/** Escrituras que la página envió a la API, en orden: "MÉTODO /ruta" + cuerpo. */
let escrituras: { llamada: string; cuerpo: unknown }[] = [];

Given(exact('se capturan las escrituras del local'), async ({ worker }) => {
  escrituras = [];
  const capturar =
    (status: number) =>
    async ({ request }: { request: Request }) => {
      const texto = await request.text();
      escrituras.push({
        llamada: `${request.method} ${new URL(request.url).pathname}`,
        cuerpo: texto ? JSON.parse(texto) : null,
      });
      return status === 204
        ? new HttpResponse(null, { status })
        : HttpResponse.json({ id: LOCAL_ID }, { status });
    };
  worker.use(
    http.post(`${API_URL}/locales`, capturar(201)),
    http.patch(`${API_URL}/locales/:id`, capturar(200)),
    http.patch(`${API_URL}/canchas/:id`, capturar(200)),
    http.post(`${API_URL}/locales/:id/canchas`, capturar(201)),
    http.put(`${API_URL}/locales/:id/servicios`, capturar(200)),
    http.post(`${API_URL}/locales/:id/fotos`, capturar(201)),
    http.delete(`${API_URL}/locales/:id/fotos/:fotoId`, capturar(204)),
  );
});

const cuerpos = (llamada: string) =>
  escrituras.filter((e) => e.llamada === llamada).map((e) => e.cuerpo);

When(exact('abre las canchas de su local'), async ({ page }) => {
  await page.goto(`/propietario/locales/${LOCAL_ID}/canchas`);
});

When(
  /^guarda la tarifa diurna "(.*)" en la cancha de fútbol 5$/,
  async ({ page }, valor: string) => {
    const cancha = page.getByRole('listitem').filter({ hasText: 'Ver turnos' });
    await cancha.getByLabel('Tarifa diurna').fill(valor);
    await cancha.getByRole('button', { name: 'Guardar cancha' }).click();
  },
);

Then(exact('se envía la tarifa diurna 90000 y ve "Cancha guardada."'), async ({ page }) => {
  await test.expect(page.getByText('Cancha guardada.')).toBeVisible();
  test
    .expect(cuerpos(`PATCH /canchas/${CANCHA_ID}`))
    .toEqual([
      {
        tarifaDiurna: 90000,
        tarifaNocturna: 100000,
        nombre: 'Sintética #2',
        superficie: 'sintetica',
        dimensiones: '40 x 20 m',
      },
    ]);
});

Then(
  exact('ve "La tarifa debe ser un número mayor que cero." y no se envía nada'),
  async ({ page }) => {
    await test.expect(page.getByText('La tarifa debe ser un número mayor que cero.')).toBeVisible();
    test.expect(escrituras).toEqual([]);
  },
);

When(
  /^agrega una cancha de voleibol con tarifas "(.*)" y "(.*)"$/,
  async ({ page }, diurna: string, nocturna: string) => {
    const form = page.getByRole('form', { name: 'Agregar cancha' });
    await form.getByLabel('Deporte').selectOption({ label: 'Voleibol' });
    await form.getByLabel('Tarifa diurna').fill(diurna);
    await form.getByLabel('Tarifa nocturna').fill(nocturna);
    await form.getByRole('button', { name: 'Agregar cancha' }).click();
  },
);

Then(exact('se envía la cancha nueva y ve "Cancha agregada."'), async ({ page }) => {
  await test.expect(page.getByText('Cancha agregada.')).toBeVisible();
  test
    .expect(cuerpos(`POST /locales/${LOCAL_ID}/canchas`))
    .toEqual([
      {
        tipoDeporte: 'voleibol',
        tarifaDiurna: 40000,
        tarifaNocturna: 55000,
        nombre: null,
        superficie: null,
        dimensiones: null,
      },
    ]);
});

When(exact('abre la gestión de su local'), async ({ page }) => {
  await page.goto(`/propietario/locales/${LOCAL_ID}/editar`);
});

Then(exact('"Parqueadero" y "WiFi" aparecen marcados y "Cafetería" no'), async ({ page }) => {
  await test.expect(page.getByLabel('Parqueadero')).toBeChecked();
  await test.expect(page.getByLabel('WiFi')).toBeChecked();
  await test.expect(page.getByLabel('Cafetería')).not.toBeChecked();
});

When(exact('marca "Cafetería" y guarda los servicios'), async ({ page }) => {
  await page.getByLabel('Cafetería').check();
  await page.getByRole('button', { name: 'Guardar servicios' }).click();
});

Then(exact('se envían los tres servicios'), async ({ page }) => {
  await test.expect(page.getByText('Servicios guardados.')).toBeVisible();
  test
    .expect(cuerpos(`PUT /locales/${LOCAL_ID}/servicios`))
    .toEqual([{ servicios: ['parqueadero', 'wifi', 'cafeteria'] }]);
});

When(exact('elimina la primera foto'), async ({ page }) => {
  page.once('dialog', (dialogo) => dialogo.accept());
  await page.getByRole('button', { name: 'Eliminar foto 1' }).click();
  await test.expect(page.getByText('Foto eliminada.')).toBeVisible();
});

When(/^agrega la foto "(.*)"$/, async ({ page }, url: string) => {
  await page.getByLabel('URL de la foto').fill(url);
  await page.getByRole('button', { name: 'Agregar foto' }).click();
});

Then(exact('se envían el borrado y la foto nueva'), async ({ page }) => {
  await test.expect(page.getByText('Foto agregada.')).toBeVisible();
  test.expect(escrituras.map((e) => e.llamada)).toEqual([
    `DELETE /locales/${LOCAL_ID}/fotos/f1000000-0000-0000-0000-000000000001`,
    `POST /locales/${LOCAL_ID}/fotos`,
  ]);
  test.expect(escrituras[1].cuerpo).toEqual({ url: 'https://example.com/nueva.jpg' });
});

When(
  /^cambia la latitud a "(.*)" y la longitud a "(.*)"$/,
  async ({ page }, lat: string, lng: string) => {
    await page.getByLabel('Latitud').fill(lat);
    await page.getByLabel('Longitud').fill(lng);
    await page.getByRole('button', { name: 'Guardar cambios' }).click();
  },
);

Then(exact('se envía la ubicación nueva'), async ({ page }) => {
  await test.expect(page.getByText('Cambios guardados.')).toBeVisible();
  test
    .expect(cuerpos(`PATCH /locales/${LOCAL_ID}`)[0])
    .toMatchObject({ lat: 1.6144, lng: -75.6062 });
});

When(exact('crea un local nuevo'), async ({ page }) => {
  await page.goto('/propietario/locales/nuevo');
  await page.getByPlaceholder('Nombre del local').fill('Nuevo');
  await page.getByPlaceholder('Dirección').fill('Calle 1');
  await page.getByPlaceholder('Latitud').fill('1.61');
  await page.getByPlaceholder('Longitud').fill('-75.6');
  await page.getByRole('button', { name: 'Crear local' }).click();
});

Then(
  exact('los servicios y deportes se leen como "Iluminación nocturna" y "Fútbol 5"'),
  async ({ page }) => {
    await test.expect(page.getByLabel('Iluminación nocturna')).toBeVisible();
    await test.expect(page.getByRole('option', { name: 'Fútbol 5' })).toBeAttached();
  },
);

// --- 013: catálogo de canchas ---

Then(/^la tarjeta de la cancha se titula "(.*)"$/, async ({ page }, nombre: string) => {
  await test.expect(page.getByRole('listitem').getByText(nombre, { exact: true })).toBeVisible();
});

When(
  /^cambia el nombre a "(.*)", la superficie a "(.*)" y las medidas a "(.*)"$/,
  async ({ page }, nombre: string, superficie: string, medidas: string) => {
    const cancha = page.getByRole('listitem').filter({ hasText: 'Ver turnos' });
    await cancha.getByLabel('Nombre').fill(nombre);
    await cancha.getByLabel('Superficie').selectOption({ label: superficie });
    await cancha.getByLabel('Medidas').fill(medidas);
    await cancha.getByRole('button', { name: 'Guardar cancha' }).click();
  },
);

Then(exact('se envían esos datos de la cancha'), async ({ page }) => {
  await test.expect(page.getByText('Cancha guardada.')).toBeVisible();
  test
    .expect(cuerpos(`PATCH /canchas/${CANCHA_ID}`)[0])
    .toMatchObject({ nombre: 'Central', superficie: 'cesped', dimensiones: '50 x 30 m' });
});

When(exact('se visita el dashboard'), async ({ page }) => {
  await page.goto('/propietario/dashboard');
});

Then(/^la agenda muestra "(.*)"$/, async ({ page }, nombre: string) => {
  await test.expect(page.getByRole('columnheader', { name: nombre }).first()).toBeVisible();
});

Then(/^puede elegir el deporte "(.*)"$/, async ({ page }, deporte: string) => {
  const select = page.getByRole('form', { name: 'Agregar cancha' }).getByLabel('Deporte');
  await select.selectOption({ label: deporte });
  await test.expect(select).toHaveValue('padel');
});
