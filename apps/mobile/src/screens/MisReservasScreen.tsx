import { useEffect, useState } from 'react';
import { View, Text, TextInput, Pressable, ActivityIndicator, FlatList } from 'react-native';
import type { ReservaPropia } from '@spotbook/shared-types';
import { api } from '../lib/api';
import { turnoYaPaso } from '../lib/horario';

const ESTADO_LABEL: Record<string, string> = {
  confirmada: 'Confirmada',
  cancelada: 'Cancelada',
};

export default function MisReservasScreen() {
  const [reservas, setReservas] = useState<ReservaPropia[]>([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [cancelandoId, setCancelandoId] = useState<string | null>(null);
  const [motivo, setMotivo] = useState('');
  const [enviando, setEnviando] = useState(false);
  const [errorCancelacion, setErrorCancelacion] = useState<string | null>(null);

  function abrirCancelacion(reservaId: string | null) {
    setCancelandoId(reservaId);
    setMotivo('');
    setErrorCancelacion(null);
  }

  async function confirmarCancelacion(reservaId: string) {
    setEnviando(true);
    setErrorCancelacion(null);
    try {
      await api.solicitarCancelacion(reservaId, motivo.trim() || undefined);
      setReservas((actuales) =>
        actuales.map((r) => (r.id === reservaId ? { ...r, solicitudCancelacion: 'pendiente' } : r)),
      );
      abrirCancelacion(null);
    } catch (err) {
      setErrorCancelacion(err instanceof Error ? err.message : 'No se pudo enviar la solicitud');
    } finally {
      setEnviando(false);
    }
  }

  useEffect(() => {
    api
      .reservasMe()
      .then(setReservas)
      .catch((err: Error) => setError(err.message))
      .finally(() => setCargando(false));
  }, []);

  if (cargando) {
    return (
      <View className="flex-1 items-center justify-center">
        <ActivityIndicator color="#22c55e" />
      </View>
    );
  }

  return (
    <View className="flex-1 bg-white px-4 pt-4">
      <Text className="text-xl font-bold text-slate-900">Mis reservas</Text>
      {error && <Text className="mt-3 text-sm text-red-600">{error}</Text>}
      <FlatList
        className="mt-3"
        data={reservas}
        keyExtractor={(r) => r.id}
        keyboardShouldPersistTaps="handled"
        renderItem={({ item }) => (
          <View className="mb-3 rounded-2xl border border-slate-200 bg-surface-light p-4">
            <View className="flex-row items-center justify-between">
              <Text className="font-bold text-slate-900">{item.localNombre}</Text>
              <Text
                className={`text-xs font-bold ${item.estado === 'confirmada' ? 'text-brand-dark' : 'text-slate-400'}`}
              >
                {ESTADO_LABEL[item.estado] ?? item.estado}
              </Text>
            </View>
            <Text className="mt-1 text-sm text-slate-600">
              {item.canchaNombre} · {item.fecha} ·{' '}
              {item.horaInicio}
            </Text>

            {item.estado === 'confirmada' && item.solicitudCancelacion === 'pendiente' && (
              <Text className="mt-2 text-xs font-bold text-amber-700">Cancelación pendiente</Text>
            )}
            {item.estado === 'confirmada' && item.solicitudCancelacion === 'rechazada' && (
              <Text className="mt-2 text-xs font-bold text-red-600">Cancelación rechazada</Text>
            )}

            {item.estado === 'confirmada' &&
              item.solicitudCancelacion !== 'pendiente' &&
              !turnoYaPaso(item.fecha, item.horaInicio) &&
              (cancelandoId === item.id ? (
                <View className="mt-3">
                  <TextInput
                    accessibilityLabel="Motivo de la cancelación"
                    value={motivo}
                    onChangeText={setMotivo}
                    placeholder="Motivo (opcional)"
                    placeholderTextColor="#94a3b8"
                    className="h-11 rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-900"
                  />
                  {errorCancelacion && (
                    <Text className="mt-2 text-xs text-red-600">{errorCancelacion}</Text>
                  )}
                  {enviando ? (
                    <ActivityIndicator className="mt-3" color="#22c55e" />
                  ) : (
                    <View className="mt-3 flex-row gap-2">
                      <Pressable
                        accessibilityRole="button"
                        onPress={() => abrirCancelacion(null)}
                        className="h-12 flex-1 items-center justify-center rounded-xl border border-slate-200 bg-white"
                      >
                        <Text className="text-sm font-bold text-slate-700">Volver</Text>
                      </Pressable>
                      <Pressable
                        accessibilityRole="button"
                        onPress={() => confirmarCancelacion(item.id)}
                        className="h-12 flex-1 items-center justify-center rounded-xl bg-red-600"
                      >
                        <Text className="text-sm font-bold text-white">Confirmar cancelación</Text>
                      </Pressable>
                    </View>
                  )}
                </View>
              ) : (
                <Pressable
                  accessibilityRole="button"
                  onPress={() => abrirCancelacion(item.id)}
                  className="mt-3 h-12 items-center justify-center rounded-xl border border-red-200 bg-red-50"
                >
                  <Text className="text-sm font-bold text-red-600">Solicitar cancelación</Text>
                </Pressable>
              ))}
          </View>
        )}
        ListEmptyComponent={
          <Text className="mt-6 text-center text-sm text-slate-500">
            Todavía no tienes reservas. ¡Explora canchas cerca de ti!
          </Text>
        }
      />
    </View>
  );
}
