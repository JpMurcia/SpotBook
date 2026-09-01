import { useEffect, useState } from 'react';
import { View, Text, StyleSheet, ActivityIndicator, Pressable, ScrollView } from 'react-native';
import MapView, { Marker } from 'react-native-maps';
import * as Location from 'expo-location';
import type { CanchaConDistancia, TipoDeporte } from '@spotbook/shared-types';
import { api } from '../lib/api';

const DEPORTES: TipoDeporte[] = ['futbol_5', 'futbol_7', 'futbol_11', 'voleibol'];

export default function MapaScreen({
  onSeleccionarLocal,
  onCerrarSesion,
}: {
  onSeleccionarLocal: (localId: string) => void;
  onCerrarSesion: () => void;
}) {
  const [ubicacion, setUbicacion] = useState<{ lat: number; lng: number } | null>(null);
  const [deporte, setDeporte] = useState<TipoDeporte | undefined>(undefined);
  const [canchas, setCanchas] = useState<CanchaConDistancia[]>([]);
  const [cargando, setCargando] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    (async () => {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        setError('Se necesita permiso de ubicación para buscar canchas cercanas.');
        return;
      }
      const posicion = await Location.getCurrentPositionAsync({});
      setUbicacion({ lat: posicion.coords.latitude, lng: posicion.coords.longitude });
    })();
  }, []);

  useEffect(() => {
    if (!ubicacion) return;
    setCargando(true);
    setError(null);
    api
      .buscarCanchas({ ...ubicacion, radiusKm: 5, deporte })
      .then(setCanchas)
      .catch((err: Error) => setError(err.message))
      .finally(() => setCargando(false));
  }, [ubicacion, deporte]);

  if (error) {
    return (
      <View className="flex-1 items-center justify-center p-4">
        <Text className="text-center text-slate-600">{error}</Text>
      </View>
    );
  }

  if (!ubicacion) {
    return (
      <View className="flex-1 items-center justify-center p-4">
        <ActivityIndicator color="#22c55e" />
        <Text className="mt-2 text-slate-600">Obteniendo ubicación...</Text>
      </View>
    );
  }

  return (
    <View className="flex-1">
      <View className="flex-row items-center justify-between px-4 pt-2">
        <Text className="text-sm font-bold text-slate-900">Explorar canchas</Text>
        <Pressable onPress={onCerrarSesion}>
          <Text className="text-xs font-semibold text-brand-dark">Cerrar sesión</Text>
        </Pressable>
      </View>
      <ScrollView horizontal className="grow-0 p-2" showsHorizontalScrollIndicator={false}>
        <Pressable onPress={() => setDeporte(undefined)}>
          <Text
            className={`mr-2 overflow-hidden rounded-2xl px-3 py-1.5 text-sm ${
              !deporte ? 'bg-brand font-semibold text-surface-dark' : 'bg-slate-100 text-slate-600'
            }`}
          >
            Todos
          </Text>
        </Pressable>
        {DEPORTES.map((d) => (
          <Pressable key={d} onPress={() => setDeporte(d)}>
            <Text
              className={`mr-2 overflow-hidden rounded-2xl px-3 py-1.5 text-sm ${
                deporte === d ? 'bg-brand font-semibold text-surface-dark' : 'bg-slate-100 text-slate-600'
              }`}
            >
              {d}
            </Text>
          </Pressable>
        ))}
      </ScrollView>
      <MapView
        style={styles.mapa}
        initialRegion={{
          latitude: ubicacion.lat,
          longitude: ubicacion.lng,
          latitudeDelta: 0.05,
          longitudeDelta: 0.05,
        }}
      >
        {canchas.map((cancha) => (
          <Marker
            key={cancha.id}
            coordinate={{ latitude: cancha.local.lat, longitude: cancha.local.lng }}
            title={cancha.local.nombre}
            description={`${cancha.tipoDeporte} · ${cancha.distanciaKm.toFixed(1)} km`}
            onPress={() => onSeleccionarLocal(cancha.localId)}
            pinColor="#16a34a"
          />
        ))}
      </MapView>
      {cargando && <ActivityIndicator color="#22c55e" style={styles.overlay} />}
      {!cargando && canchas.length === 0 && (
        <Text className="absolute bottom-6 self-center rounded-lg bg-white px-3 py-2 text-sm text-slate-600 shadow">
          No hay canchas disponibles con este filtro.
        </Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  mapa: { flex: 1 },
  overlay: { position: 'absolute', top: '50%', alignSelf: 'center' },
});
