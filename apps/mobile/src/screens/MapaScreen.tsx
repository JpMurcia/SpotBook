import { useEffect, useState } from 'react';
import { View, Text, StyleSheet, ActivityIndicator, Pressable, ScrollView } from 'react-native';
import MapView, { Marker } from 'react-native-maps';
import * as Location from 'expo-location';
import type { CanchaConDistancia, TipoDeporte } from '@spotbook/shared-types';
import { api } from '../lib/api';

const DEPORTES: TipoDeporte[] = ['futbol_5', 'futbol_7', 'futbol_11', 'voleibol'];

export default function MapaScreen({
  onSeleccionarLocal,
}: {
  onSeleccionarLocal: (localId: string) => void;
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
      <View style={styles.centrado}>
        <Text>{error}</Text>
      </View>
    );
  }

  if (!ubicacion) {
    return (
      <View style={styles.centrado}>
        <ActivityIndicator />
        <Text>Obteniendo ubicación...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <ScrollView horizontal style={styles.filtros} showsHorizontalScrollIndicator={false}>
        <Pressable onPress={() => setDeporte(undefined)}>
          <Text style={[styles.filtro, !deporte && styles.filtroActivo]}>Todos</Text>
        </Pressable>
        {DEPORTES.map((d) => (
          <Pressable key={d} onPress={() => setDeporte(d)}>
            <Text style={[styles.filtro, deporte === d && styles.filtroActivo]}>{d}</Text>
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
          />
        ))}
      </MapView>
      {cargando && <ActivityIndicator style={styles.overlay} />}
      {!cargando && canchas.length === 0 && (
        <Text style={styles.vacio}>No hay canchas disponibles con este filtro.</Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  centrado: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 16 },
  filtros: { flexGrow: 0, padding: 8 },
  filtro: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    marginRight: 8,
    borderRadius: 16,
    backgroundColor: '#eee',
    overflow: 'hidden',
  },
  filtroActivo: { backgroundColor: '#1d4ed8', color: '#fff' },
  mapa: { flex: 1 },
  overlay: { position: 'absolute', top: '50%', alignSelf: 'center' },
  vacio: { position: 'absolute', bottom: 24, alignSelf: 'center', backgroundColor: '#fff', padding: 8 },
});
