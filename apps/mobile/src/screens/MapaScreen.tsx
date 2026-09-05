import { useEffect, useState } from 'react';
import { View, Text, StyleSheet, ActivityIndicator, Pressable, ScrollView, TextInput } from 'react-native';
import MapView, { Marker } from 'react-native-maps';
import * as Location from 'expo-location';
import type { CanchaConDistancia, TipoDeporte, Usuario } from '@spotbook/shared-types';
import { api } from '../lib/api';

const DEPORTES: TipoDeporte[] = ['futbol_5', 'futbol_7', 'futbol_11', 'voleibol'];

const DEPORTE_LABEL: Record<TipoDeporte, string> = {
  futbol_5: 'Fútbol 5',
  futbol_7: 'Fútbol 7',
  futbol_11: 'Fútbol 11',
  voleibol: 'Voleibol',
};

function saludo(): string {
  const hora = new Date().getHours();
  if (hora < 12) return 'Buenos días';
  if (hora < 19) return 'Buenas tardes';
  return 'Buenas noches';
}

export default function MapaScreen({
  usuario,
  onSeleccionarLocal,
}: {
  usuario: Usuario | null;
  onSeleccionarLocal: (localId: string) => void;
}) {
  const [ubicacion, setUbicacion] = useState<{ lat: number; lng: number } | null>(null);
  const [deporte, setDeporte] = useState<TipoDeporte | undefined>(undefined);
  const [texto, setTexto] = useState('');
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
    const timeout = setTimeout(() => {
      api
        .buscarCanchas({ ...ubicacion, radiusKm: 5, deporte, q: texto.trim() || undefined })
        .then(setCanchas)
        .catch((err: Error) => setError(err.message))
        .finally(() => setCargando(false));
    }, 300);
    return () => clearTimeout(timeout);
  }, [ubicacion, deporte, texto]);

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
    <ScrollView className="flex-1 bg-white" stickyHeaderIndices={[0]}>
      <View className="bg-white pb-2 pt-1">
        <View className="flex-row items-center justify-between px-4 pt-2">
          <View>
            <Text className="text-xs font-semibold text-slate-500">
              {saludo()}
              {usuario ? `, ${usuario.nombre.split(' ')[0]}` : ''}
            </Text>
            <Text className="text-sm font-extrabold text-slate-900">📍 Florencia, Caquetá</Text>
          </View>
        </View>

        <View className="mt-2 px-4">
          <TextInput
            value={texto}
            onChangeText={setTexto}
            placeholder="Buscar cancha, barrio o complejo…"
            placeholderTextColor="#94a3b8"
            className="h-11 rounded-2xl border border-slate-200 bg-surface-light px-4 text-sm text-slate-900"
          />
        </View>

        <ScrollView horizontal className="mt-2 grow-0 px-4" showsHorizontalScrollIndicator={false}>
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
                {DEPORTE_LABEL[d]}
              </Text>
            </Pressable>
          ))}
        </ScrollView>
      </View>

      <View style={styles.mapaContenedor}>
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
              description={`${DEPORTE_LABEL[cancha.tipoDeporte]} · ${cancha.distanciaKm.toFixed(1)} km`}
              onPress={() => onSeleccionarLocal(cancha.localId)}
              pinColor="#16a34a"
            />
          ))}
        </MapView>
        {cargando && <ActivityIndicator color="#22c55e" style={styles.overlay} />}
      </View>

      <View className="px-4 pb-6 pt-4">
        <Text className="text-base font-extrabold text-slate-900">Canchas cerca de ti</Text>
        {!cargando && canchas.length === 0 && (
          <Text className="mt-3 text-sm text-slate-500">No hay canchas disponibles con este filtro.</Text>
        )}
        <View className="mt-3 gap-3">
          {canchas.map((cancha) => (
            <Pressable
              key={cancha.id}
              onPress={() => onSeleccionarLocal(cancha.localId)}
              className="rounded-2xl border border-slate-200 bg-white p-3"
            >
              <View className="flex-row items-start justify-between gap-2">
                <Text className="flex-1 font-extrabold text-slate-900">{cancha.local.nombre}</Text>
                <Text className="text-xs font-bold text-slate-500">
                  {cancha.distanciaKm.toFixed(1)} km
                </Text>
              </View>
              <Text className="mt-0.5 text-xs text-slate-500">{cancha.local.direccionTexto}</Text>
              <View className="mt-2 flex-row items-center justify-between">
                <Text className="rounded-lg bg-slate-100 px-2 py-1 text-[11px] font-bold text-slate-700">
                  {DEPORTE_LABEL[cancha.tipoDeporte]}
                </Text>
                <Text className="text-sm font-extrabold text-brand-dark">
                  Desde ${cancha.tarifaDiurna.toLocaleString('es-CO')}
                  <Text className="text-[10px] font-bold text-slate-500">/h</Text>
                </Text>
              </View>
            </Pressable>
          ))}
        </View>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  mapaContenedor: { height: 260 },
  mapa: { flex: 1 },
  overlay: { position: 'absolute', top: '50%', alignSelf: 'center' },
});
