import { useState } from 'react';
import { View, Text, Pressable, ActivityIndicator, Linking } from 'react-native';
import { api, ApiError } from '../lib/api';
import type { CrearReservaResponse } from '@spotbook/shared-types';

export default function ConfirmarReservaScreen({
  turnoId,
  onVolver,
  onSesionExpirada,
}: {
  turnoId: string;
  onVolver: () => void;
  onSesionExpirada: () => void;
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
        <Text className="mb-4 text-xl font-bold text-slate-900">¡Reserva confirmada!</Text>
        <Pressable
          className="my-2 rounded-lg bg-brand px-6 py-3.5"
          onPress={() => Linking.openURL(resultado.whatsappLink)}
        >
          <Text className="font-semibold text-surface-dark">Contactar al local por WhatsApp</Text>
        </Pressable>
        <Pressable onPress={onVolver}>
          <Text className="mt-3 font-medium text-brand-dark">Volver al mapa</Text>
        </Pressable>
      </View>
    );
  }

  return (
    <View className="flex-1 items-center justify-center p-6">
      <Text className="mb-4 text-xl font-bold text-slate-900">Confirmar reserva</Text>
      {error && <Text className="mb-3 text-red-600">{error}</Text>}
      {cargando ? (
        <ActivityIndicator color="#22c55e" />
      ) : (
        <Pressable className="my-2 rounded-lg bg-brand px-6 py-3.5" onPress={confirmar}>
          <Text className="font-semibold text-surface-dark">Confirmar</Text>
        </Pressable>
      )}
      <Pressable onPress={onVolver}>
        <Text className="mt-3 font-medium text-brand-dark">Cancelar</Text>
      </Pressable>
    </View>
  );
}
