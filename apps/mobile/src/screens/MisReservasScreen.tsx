import { useEffect, useState } from 'react';
import { View, Text, ActivityIndicator, FlatList } from 'react-native';
import type { ReservaConDetalle } from '@spotbook/shared-types';
import { api } from '../lib/api';

const DEPORTE_LABEL: Record<string, string> = {
  futbol_5: 'Fútbol 5',
  futbol_7: 'Fútbol 7',
  futbol_11: 'Fútbol 11',
  voleibol: 'Voleibol',
};

const ESTADO_LABEL: Record<string, string> = {
  confirmada: 'Confirmada',
  cancelada: 'Cancelada',
};

export default function MisReservasScreen() {
  const [reservas, setReservas] = useState<ReservaConDetalle[]>([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState<string | null>(null);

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
              {DEPORTE_LABEL[item.tipoDeporte] ?? item.tipoDeporte} · {item.fecha} ·{' '}
              {item.horaInicio}
            </Text>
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
