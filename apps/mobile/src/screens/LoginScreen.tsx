import { useState } from 'react';
import { View, Text, TextInput, Pressable, ActivityIndicator } from 'react-native';
import type { Usuario } from '@spotbook/shared-types';
import { api, setAccessToken, setRefreshToken } from '../lib/api';
import * as session from '../lib/session';

export default function LoginScreen({
  onLoginExitoso,
  onIrARegistro,
}: {
  onLoginExitoso: (usuario: Usuario) => void;
  onIrARegistro: () => void;
}) {
  const [identificador, setIdentificador] = useState('');
  const [password, setPassword] = useState('');
  const [cargando, setCargando] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function iniciarSesion() {
    setCargando(true);
    setError(null);
    try {
      const respuesta = await api.login(identificador, password);
      setAccessToken(respuesta.accessToken);
      setRefreshToken(respuesta.refreshToken);
      await session.guardarSesion({
        accessToken: respuesta.accessToken,
        refreshToken: respuesta.refreshToken,
        usuario: respuesta.usuario,
      });
      onLoginExitoso(respuesta.usuario);
    } catch {
      setError('No pudimos iniciar sesión. Verifica tus datos e intenta de nuevo.');
    } finally {
      setCargando(false);
    }
  }

  return (
    <View className="flex-1 justify-center bg-surface-dark px-7">
      <View className="items-center">
        <View className="h-16 w-16 items-center justify-center rounded-3xl bg-brand">
          <Text className="text-3xl">📍</Text>
        </View>
        <Text className="mt-3 text-3xl font-extrabold text-white">SpotBook</Text>
        <Text className="text-xs font-semibold text-brand">Tu cancha, a un toque</Text>
      </View>

      <View className="mt-10">
        <Text className="text-xs font-bold uppercase tracking-wide text-ink-subtle">
          Teléfono o correo
        </Text>
        <TextInput
          accessibilityLabel="Teléfono o email"
          value={identificador}
          onChangeText={setIdentificador}
          placeholder="+57 300 000 0000"
          placeholderTextColor="#64748b"
          autoCapitalize="none"
          keyboardType="email-address"
          className="mt-1.5 h-12 rounded-2xl border border-white/10 bg-white/5 px-4 text-sm text-ink-light"
        />

        <Text className="mt-4 text-xs font-bold uppercase tracking-wide text-ink-subtle">
          Contraseña
        </Text>
        <TextInput
          accessibilityLabel="Contraseña"
          value={password}
          onChangeText={setPassword}
          placeholder="••••••••"
          placeholderTextColor="#64748b"
          secureTextEntry
          className="mt-1.5 h-12 rounded-2xl border border-white/10 bg-white/5 px-4 text-base text-ink-light"
        />
      </View>

      {error && <Text className="mt-4 text-sm text-red-400">{error}</Text>}

      {cargando ? (
        <ActivityIndicator className="mt-6" color="#22c55e" />
      ) : (
        <Pressable accessibilityRole="button"
          className="mt-6 h-14 items-center justify-center rounded-2xl bg-brand"
          onPress={iniciarSesion}
          disabled={!identificador || !password}
        >
          <Text className="text-base font-extrabold text-surface-dark">Iniciar sesión</Text>
        </Pressable>
      )}

      <Pressable accessibilityRole="button" className="mt-6 min-h-12 items-center justify-center" onPress={onIrARegistro}>
        <Text className="text-xs font-medium text-ink-subtle">
          ¿No tienes cuenta? <Text className="font-bold text-brand">Regístrate</Text>
        </Text>
      </Pressable>
    </View>
  );
}
