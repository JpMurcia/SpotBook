import { useState } from 'react';
import { View, Text, Pressable, ActivityIndicator, ScrollView, KeyboardAvoidingView, Platform } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import Campo from '../components/Campo';
import { MODO_DEMO } from '../lib/demo';
import { muestraIndicativo, normalizarIdentificador } from '../lib/telefono';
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

  const completo = !!identificador && !!password;

  async function iniciarSesion(usuario = identificador, clave = password) {
    if (!usuario || !clave) return;
    setCargando(true);
    setError(null);
    try {
      const respuesta = await api.login(normalizarIdentificador(usuario), clave);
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
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      className="flex-1 bg-surface-dark"
    >
      <ScrollView
        contentContainerStyle={{ flexGrow: 1, justifyContent: 'center', padding: 28 }}
        keyboardShouldPersistTaps="handled"
      >
        <View className="items-center">
          <View className="h-16 w-16 items-center justify-center rounded-3xl bg-brand">
            <Ionicons name="location" size={34} color="#0f172a" />
          </View>
          <Text className="mt-3 text-3xl font-extrabold text-white">SpotBook</Text>
          <Text className="text-sm font-semibold text-brand">Tu cancha, a un toque</Text>
        </View>

        <View className="mt-8">
          <Campo
            label="Teléfono o correo"
            indicativo={muestraIndicativo(identificador)}
            value={identificador}
            onChangeText={setIdentificador}
            placeholder="300 000 0000"
            autoCapitalize="none"
            keyboardType="email-address"
          />
          <Campo
            label="Contraseña"
            secreto
            value={password}
            onChangeText={setPassword}
            placeholder="••••••••"
            returnKeyType="go"
            onSubmitEditing={() => iniciarSesion()}
          />
        </View>

        {error && (
          <Text accessibilityRole="alert" className="mt-4 text-sm text-red-400">
            {error}
          </Text>
        )}

        {cargando ? (
          <ActivityIndicator className="mt-6" color="#22c55e" />
        ) : (
          <Pressable
            accessibilityRole="button"
            className={`mt-6 h-14 items-center justify-center rounded-2xl bg-brand ${completo ? '' : 'opacity-50'}`}
            onPress={() => iniciarSesion()}
            disabled={!completo}
          >
            <Text className="text-base font-extrabold text-surface-dark">Iniciar sesión</Text>
          </Pressable>
        )}

        {MODO_DEMO && !cargando && (
          <Pressable
            accessibilityRole="button"
            onPress={() => iniciarSesion('3000000002', 'Test1234!')}
            className="mt-3 h-14 items-center justify-center rounded-2xl border border-brand/40"
          >
            <Text className="text-base font-bold text-brand">Entrar con cuenta de prueba</Text>
          </Pressable>
        )}

        <Pressable
          accessibilityRole="button"
          className="mt-4 min-h-12 items-center justify-center"
          onPress={onIrARegistro}
        >
          <Text className="text-sm font-medium text-ink-subtle">
            ¿No tienes cuenta? <Text className="font-bold text-brand">Regístrate</Text>
          </Text>
        </Pressable>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
