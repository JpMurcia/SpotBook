// Modo demo: la app completa sin backend. jest.setup usa onUnhandledRequest 'error' y estas
// pruebas no tienen handlers para las rutas nuevas, así que cualquier llamada de red las rompería.
// El indicador se fija con un mock: Babel sustituye EXPO_PUBLIC_* al compilar, no al ejecutar.
jest.mock('../../src/lib/demo', () => ({ ...jest.requireActual('../../src/lib/demo'), MODO_DEMO: true }));

import React from 'react';
import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { server } from '../jest.setup';

import App from '../../App';
import { demoApi } from '../../src/lib/demo';
import { normalizarIdentificador } from '../../src/lib/telefono';

const CENTRO = { lat: 1.6144, lng: -75.6062, radiusKm: 5 };

function manana(): string {
  const d = new Date();
  d.setDate(d.getDate() + 1);
  return new Intl.DateTimeFormat('en-CA').format(d);
}

async function turnoLibreDeManana() {
  const [cancha] = await demoApi.buscarCanchas(CENTRO);
  const turnos = await demoApi.listarTurnos(cancha.id, manana());
  return { cancha, turno: turnos.find((t) => t.estado === 'disponible')!, turnos };
}

const entrar = () => demoApi.login('+573000000002', 'Test1234!');

describe('Modo demo', () => {
  beforeEach(() => server.resetHandlers());

  it('entra con el jugador de prueba por teléfono o correo y rechaza otra contraseña', async () => {
    expect((await entrar()).usuario.rol).toBe('jugador');
    expect((await demoApi.login('jugador.seed@example.com', 'Test1234!')).usuario.telefono).toBe('+573000000002');
    await expect(demoApi.login('+573000000002', 'otra')).rejects.toMatchObject({ status: 401 });
  });

  it('busca por deporte y texto', async () => {
    expect((await demoApi.buscarCanchas(CENTRO)).length).toBe(16);
    expect((await demoApi.buscarCanchas({ ...CENTRO, deporte: 'voleibol' })).length).toBe(3);
    expect((await demoApi.buscarCanchas({ ...CENTRO, q: 'bosque' })).map((c) => c.local.nombre)).toEqual([
      'Cancha Sintética El Bosque',
    ]);
  });

  it('reserva un turno una sola vez y permite pedir la cancelación una sola vez', async () => {
    await entrar();
    const { turno } = await turnoLibreDeManana();
    const { reserva } = await demoApi.crearReserva(turno.id);
    await expect(demoApi.crearReserva(turno.id)).rejects.toMatchObject({ status: 409 });

    const mias = await demoApi.reservasMe();
    expect(mias.find((r) => r.id === reserva.id)?.solicitudCancelacion).toBeNull();

    await demoApi.solicitarCancelacion(reserva.id);
    await expect(demoApi.solicitarCancelacion(reserva.id)).rejects.toMatchObject({ status: 409 });
  });

  it('registra un usuario nuevo sin reservas y rechaza un teléfono repetido', async () => {
    const nuevo = { nombre: 'Ana', telefono: '+573009999999', password: 'clave1234', rol: 'jugador' as const };
    await demoApi.register(nuevo);
    expect(await demoApi.reservasMe()).toEqual([]);
    await expect(demoApi.register(nuevo)).rejects.toMatchObject({ status: 409 });
  });

  it('completa el +57 sin romper correos ni números de otro país', () => {
    expect(normalizarIdentificador('300 000 0002')).toBe('+573000000002');
    expect(normalizarIdentificador('+57 300 000 0002')).toBe('+573000000002');
    expect(normalizarIdentificador('573000000002')).toBe('+573000000002');
    expect(normalizarIdentificador('+1 202 555 0100')).toBe('+12025550100');
    expect(normalizarIdentificador(' jugador.seed@example.com ')).toBe('jugador.seed@example.com');
  });

  it('la app abre sesión y lista las canchas sin red', async () => {
    render(React.createElement(App));
    await waitFor(() => screen.getByText('Iniciar sesión'));
    fireEvent.changeText(screen.getByPlaceholderText('300 000 0000'), '300 000 0002');
    fireEvent.changeText(screen.getByPlaceholderText('••••••••'), 'Test1234!');
    fireEvent.press(screen.getByText('Iniciar sesión'));
    await waitFor(() => expect(screen.getAllByText('Complejo Deportivo Central').length).toBeGreaterThan(0));
  });
});
