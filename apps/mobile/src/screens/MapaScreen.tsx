import { useEffect, useState } from 'react';
import { View, Text, StyleSheet, ActivityIndicator, Pressable, ScrollView, TextInput, Platform } from 'react-native';
import MapView, { Marker } from 'react-native-maps';
import * as Location from 'expo-location';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { ICONO_DEPORTE } from '../lib/deportes';
import type { CanchaConDistancia, TipoDeporte, Usuario } from '@spotbook/shared-types';
import { api } from '../lib/api';
import { MODO_DEMO, UBICACION_DEMO } from '../lib/demo';

const DEPORTES: TipoDeporte[] = ['futbol_5', 'futbol_7', 'futbol_11', 'voleibol', 'padel'];

const DEPORTE_LABEL: Record<TipoDeporte, string> = {
  futbol_5: 'Fútbol 5',
  futbol_7: 'Fútbol 7',
  futbol_11: 'Fútbol 11',
  voleibol: 'Voleibol',
  padel: 'Pádel',
};

const precioDesde = (c: CanchaConDistancia) => Math.min(c.tarifaDiurna, c.tarifaNocturna);

/** Un resultado por local (su cancha más barata): así los pines no se apilan en el mismo punto. */
function unoPorLocal(canchas: CanchaConDistancia[]): CanchaConDistancia[] {
  const porLocal = new Map<string, CanchaConDistancia>();
  for (const c of canchas) {
    const actual = porLocal.get(c.localId);
    if (!actual || precioDesde(c) < precioDesde(actual)) porLocal.set(c.localId, c);
  }
  return [...porLocal.values()];
}

function saludo(): string {
  const hora = new Date().getHours();
  if (hora < 12) return 'Buenos días';
  if (hora < 19) return 'Buenas tardes';
  return 'Buenas noches';
}

export default function MapaScreen({
  usuario,
  enfocarBusqueda,
  onSeleccionarLocal,
}: {
  usuario: Usuario | null;
  enfocarBusqueda: boolean;
  onSeleccionarLocal: (localId: string, canchaId: string) => void;
}) {
  const [ubicacion, setUbicacion] = useState<{ lat: number; lng: number } | null>(null);
  const [deporte, setDeporte] = useState<TipoDeporte | undefined>(undefined);
  const [texto, setTexto] = useState('');
  const [canchas, setCanchas] = useState<CanchaConDistancia[]>([]);
  const [cargando, setCargando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // En Android, MapView cierra la app si se compiló sin clave de Google Maps.
  const hayMapa =
    !MODO_DEMO && (Platform.OS !== 'android' || !!process.env.EXPO_PUBLIC_GOOGLE_MAPS_API_KEY);

  useEffect(() => {
    (async () => {
      // La demo no pide GPS: sus canchas están en Florencia.
      if (MODO_DEMO) {
        setUbicacion(UBICACION_DEMO);
        return;
      }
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
            <View className="flex-row items-center gap-1">
              <Ionicons name="location" size={16} color="#16a34a" />
              <Text className="text-base font-extrabold text-slate-900">Florencia, Caquetá</Text>
            </View>
          </View>
        </View>

        <View className="mt-2 px-4">
          <TextInput
            // Cambiar la key vuelve a montar el campo, y autoFocus actúa al entrar en "Buscar".
            key={enfocarBusqueda ? 'buscar' : 'inicio'}
            autoFocus={enfocarBusqueda}
            accessibilityLabel="Buscar cancha, barrio o complejo"
            value={texto}
            onChangeText={setTexto}
            placeholder="Buscar cancha, barrio o complejo…"
            placeholderTextColor="#94a3b8"
            className="h-11 rounded-2xl border border-slate-200 bg-surface-light px-4 text-sm text-slate-900"
          />
        </View>

        <ScrollView horizontal className="mt-2 grow-0 px-4" showsHorizontalScrollIndicator={false}>
          <Pressable
            accessibilityRole="button"
            accessibilityState={{ selected: !deporte }}
            onPress={() => setDeporte(undefined)}
            className="min-h-12 justify-center"
          >
            <Text
              className={`mr-2 overflow-hidden rounded-2xl px-3 py-1.5 text-sm ${
                !deporte ? 'bg-brand font-semibold text-surface-dark' : 'bg-slate-100 text-slate-600'
              }`}
            >
              Todos
            </Text>
          </Pressable>
          {DEPORTES.map((d) => (
            <Pressable
              key={d}
              accessibilityRole="button"
              accessibilityState={{ selected: deporte === d }}
              onPress={() => setDeporte(d)}
              className="min-h-12 justify-center"
            >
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

      <View style={hayMapa ? styles.mapaContenedor : undefined}>
        {hayMapa && <MapView
          style={styles.mapa}
          initialRegion={{
            latitude: ubicacion.lat,
            longitude: ubicacion.lng,
            latitudeDelta: 0.05,
            longitudeDelta: 0.05,
          }}
        >
          {unoPorLocal(canchas).map((cancha) => (
            <Marker
              key={cancha.localId}
              coordinate={{ latitude: cancha.local.lat, longitude: cancha.local.lng }}
              title={cancha.local.nombre}
              description={`${DEPORTE_LABEL[cancha.tipoDeporte]} · ${cancha.distanciaKm.toFixed(1)} km`}
              onPress={() => onSeleccionarLocal(cancha.localId, cancha.id)}
              pinColor="#16a34a"
            >
              <View testID="precio-pin" className="rounded-xl border border-white bg-brand-dark px-2 py-1">
                <Text className="text-xs font-extrabold text-white">
                  Desde ${precioDesde(cancha).toLocaleString('es-CO')}
                </Text>
              </View>
            </Marker>
          ))}
        </MapView>}
        {cargando && <ActivityIndicator color="#22c55e" style={styles.overlay} />}
      </View>

      <View className="px-4 pb-6 pt-4">
        <Text className="text-lg font-extrabold text-slate-900">Canchas cerca de ti</Text>
        {!cargando && canchas.length > 0 && (
          <Text className="text-xs text-slate-500">
            {canchas.length === 1 ? '1 cancha' : `${canchas.length} canchas`} a menos de 5 km
          </Text>
        )}
        {!cargando && canchas.length === 0 && (
          <Text className="mt-3 text-sm text-slate-500">No hay canchas disponibles con este filtro.</Text>
        )}
        <View className="mt-3 gap-3">
          {canchas.map((cancha) => (
            <Pressable
              key={cancha.id}
              accessibilityRole="button"
              onPress={() => onSeleccionarLocal(cancha.localId, cancha.id)}
              className="rounded-2xl border border-slate-200 bg-white p-3"
            >
              <View className="flex-row gap-3">
                <View className="h-14 w-14 items-center justify-center rounded-2xl bg-surface-dark">
                  <MaterialCommunityIcons
                    name={ICONO_DEPORTE[cancha.tipoDeporte]}
                    size={28}
                    color="#22c55e"
                  />
                </View>
                <View className="flex-1">
                  <Text className="text-base font-extrabold text-slate-900">{cancha.local.nombre}</Text>
                  <Text className="mt-0.5 text-xs text-slate-500">{cancha.local.direccionTexto}</Text>
                </View>
              </View>
              <View className="mt-3 flex-row items-center justify-between gap-2">
                <Text className="rounded-lg bg-slate-100 px-2 py-1 text-xs font-bold text-slate-700">
                  {cancha.nombre
                    ? `${cancha.canchaNombre} · ${DEPORTE_LABEL[cancha.tipoDeporte]}`
                    : cancha.canchaNombre}
                </Text>
                <Text className="text-xs font-bold text-slate-500">
                  {cancha.distanciaKm.toFixed(1)} km
                </Text>
                <Text className="ml-auto text-base font-extrabold text-brand-dark">
                  Desde ${precioDesde(cancha).toLocaleString('es-CO')}
                  <Text className="text-xs font-bold text-slate-500">/h</Text>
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
