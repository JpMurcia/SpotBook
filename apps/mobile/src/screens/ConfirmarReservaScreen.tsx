import { useState } from 'react';
import { View, Text, Pressable, ActivityIndicator, Linking, ScrollView } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { api, ApiError } from '../lib/api';
import type { CrearReservaResponse } from '@spotbook/shared-types';
import type { DatosReserva } from '../lib/types';
import { MODO_DEMO } from '../lib/demo';

const formatoMoneda = (n: number) => `$${n.toLocaleString('es-CO')}`;

export default function ConfirmarReservaScreen({
  turnoId,
  datos,
  onVolver,
  onSesionExpirada,
  onVerReservas,
}: {
  turnoId: string;
  datos: DatosReserva;
  onVolver: () => void;
  onSesionExpirada: () => void;
  onVerReservas: () => void;
}) {
  const [cargando, setCargando] = useState(false);
  const [resultado, setResultado] = useState<CrearReservaResponse | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function confirmar() {
    setCargando(true);
    setError(null);
    try {
      const respuesta = await api.crearReserva(turnoId);
      setResultado(respuesta);
    } catch (err) {
      // Ya se intentó renovar el accessToken una vez dentro de api.ts (request()); si sigue
      // en 401 aquí, el refreshToken también expiró — no tiene sentido mostrar un error
      // genérico en checkout, se fuerza volver a login (FR-006, T007 de 003-login-movil).
      if (err instanceof ApiError && err.status === 401) {
        onSesionExpirada();
        return;
      }
      setError(err instanceof Error ? err.message : 'Error al confirmar la reserva');
    } finally {
      setCargando(false);
    }
  }

  if (resultado) {
    return (
      <View className="flex-1 items-center justify-center p-6">
        <Ionicons name="checkmark-circle" size={88} color="#22c55e" />
        <Text className="mt-3 text-2xl font-extrabold text-slate-900">¡Reserva confirmada!</Text>
        <Text className="mb-5 mt-1 text-center text-sm text-slate-600">
          {datos.localNombre} · {datos.fechaLabel} · {datos.horaInicio}
        </Text>
        <Pressable
          accessibilityRole="button"
          onPress={onVerReservas}
          className="mb-2 h-14 items-center justify-center self-stretch rounded-2xl bg-surface-dark"
        >
          <Text className="font-extrabold text-white">Ver mis reservas</Text>
        </Pressable>
        {!!resultado.whatsappLink && (
          <Pressable
            accessibilityRole="button"
            className="my-2 rounded-lg bg-brand px-6 py-3.5"
            onPress={() => Linking.openURL(resultado.whatsappLink)}
          >
            <Text className="font-semibold text-surface-dark">Contactar al local por WhatsApp</Text>
          </Pressable>
        )}
        <Pressable accessibilityRole="button" onPress={onVolver} className="min-h-12 justify-center">
          <Text className="mt-3 font-medium text-brand-dark">Volver al mapa</Text>
        </Pressable>
      </View>
    );
  }

  return (
    <ScrollView className="flex-1 bg-white px-5 pt-4">
      <Text className="text-xl font-bold text-slate-900">Resumen de reserva</Text>

      <View className="mt-4 rounded-2xl border border-slate-200 p-4">
        <Text className="text-base font-extrabold text-slate-900">{datos.localNombre}</Text>
        <Text className="mt-0.5 text-sm text-slate-600">{datos.canchaNombre}</Text>
        <Text className="text-sm text-slate-600">{datos.direccionTexto}</Text>
        <View className="mt-3 gap-1.5 border-t border-slate-100 pt-3">
          <Text className="text-sm font-semibold text-slate-800">📅 {datos.fechaLabel}</Text>
          <Text className="text-sm font-semibold text-slate-800">
            🕐 {datos.horaInicio} ({datos.duracionMinutos} min)
          </Text>
        </View>
      </View>

      <View className="mt-4 rounded-2xl border border-slate-200 p-4">
        <Text className="text-[11px] font-extrabold uppercase tracking-wide text-slate-400">
          Desglose del valor
        </Text>
        <View className="mt-2 flex-row justify-between">
          <Text className="text-sm text-slate-700">
            Tarifa {datos.esNocturno ? 'nocturna 💡' : 'diurna'} ({datos.duracionMinutos} min)
          </Text>
          <Text className="text-sm font-semibold text-slate-700">{formatoMoneda(datos.tarifa)}</Text>
        </View>
        <View className="mt-1.5 flex-row justify-between">
          <Text className="text-sm text-slate-700">Servicio SpotBook</Text>
          <Text className="text-sm font-semibold text-brand-dark">Gratis</Text>
        </View>
        <View className="mt-2.5 flex-row items-baseline justify-between border-t border-slate-100 pt-2.5">
          <Text className="text-sm font-bold text-slate-900">Total a pagar en sitio</Text>
          <Text className="text-xl font-extrabold text-slate-900">{formatoMoneda(datos.tarifa)}</Text>
        </View>
      </View>

      <View className="mt-4 rounded-2xl border border-brand/30 bg-brand/5 p-3">
        <Text className="text-xs font-medium leading-5 text-brand-dark">
          El pago se coordina directo con el dueño del local por WhatsApp o en efectivo al llegar.
          SpotBook no cobra comisión.
        </Text>
      </View>

      {error && <Text className="mt-3 text-sm text-red-600">{error}</Text>}

      {cargando ? (
        <ActivityIndicator className="mt-5" color="#22c55e" />
      ) : (
        <Pressable accessibilityRole="button" className="mt-5 h-14 items-center justify-center rounded-2xl bg-brand" onPress={confirmar}>
          <Text className="font-extrabold text-surface-dark">
            {MODO_DEMO ? 'Confirmar reserva' : 'Confirmar y enviar por WhatsApp'}
          </Text>
        </Pressable>
      )}
      <Pressable accessibilityRole="button" onPress={onVolver} className="mb-8 mt-3 min-h-12 items-center justify-center">
        <Text className="font-medium text-brand-dark">Cancelar</Text>
      </Pressable>
    </ScrollView>
  );
}
