import { useEffect, useState } from 'react';
import { View, Text, ActivityIndicator, Pressable, FlatList } from 'react-native';
import { api } from '../lib/api';

interface Turno {
  id: string;
  horaInicio: string;
  duracionMinutos: number;
  estado: string;
}

interface LocalDetalle {
  id: string;
  nombre: string;
  direccionTexto: string;
  servicios: string[];
  canchas: { id: string; tipoDeporte: string }[];
}

export default function LocalDetalleScreen({
  localId,
  onSeleccionarTurno,
  onVolver,
}: {
  localId: string;
  onSeleccionarTurno: (turnoId: string) => void;
  onVolver: () => void;
}) {
  const [local, setLocal] = useState<LocalDetalle | null>(null);
  const [turnos, setTurnos] = useState<Turno[]>([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const hoy = new Date().toISOString().slice(0, 10);

  useEffect(() => {
    setCargando(true);
    api
      .obtenerLocal(localId)
      .then(async (detalle) => {
        setLocal(detalle);
        if (detalle.canchas[0]) {
          const disponibles = await api.listarTurnos(detalle.canchas[0].id, hoy);
          setTurnos(disponibles);
        }
      })
      .catch((err: Error) => setError(err.message))
      .finally(() => setCargando(false));
  }, [localId]);

  if (cargando) {
    return (
      <View className="flex-1 items-center justify-center p-4">
        <ActivityIndicator color="#22c55e" />
      </View>
    );
  }

  if (error || !local) {
    return (
      <View className="flex-1 items-center justify-center p-4">
        <Text className="text-slate-600">{error ?? 'Local no encontrado'}</Text>
        <Pressable onPress={onVolver}>
          <Text className="mt-3 font-medium text-brand-dark">Volver al mapa</Text>
        </Pressable>
      </View>
    );
  }

  return (
    <View className="flex-1 p-4">
      <Pressable onPress={onVolver}>
        <Text className="font-medium text-brand-dark">← Volver al mapa</Text>
      </Pressable>
      <Text className="mt-2 text-xl font-bold text-slate-900">{local.nombre}</Text>
      <Text className="text-slate-600">{local.direccionTexto}</Text>
      <Text className="mt-3 font-semibold text-slate-900">
        Servicios: <Text className="font-normal text-slate-600">{local.servicios.join(', ') || 'ninguno'}</Text>
      </Text>
      <Text className="mt-3 font-semibold text-slate-900">Turnos disponibles hoy ({hoy}):</Text>
      <FlatList
        className="mt-2"
        data={turnos.filter((t) => t.estado === 'disponible')}
        keyExtractor={(t) => t.id}
        renderItem={({ item }) => (
          <Pressable
            className="mt-2 rounded-lg bg-surface-light px-4 py-3"
            onPress={() => onSeleccionarTurno(item.id)}
          >
            <Text className="text-slate-900">
              {item.horaInicio} ({item.duracionMinutos} min)
            </Text>
          </Pressable>
        )}
        ListEmptyComponent={<Text className="mt-2 text-slate-600">No hay turnos disponibles hoy.</Text>}
      />
    </View>
  );
}
