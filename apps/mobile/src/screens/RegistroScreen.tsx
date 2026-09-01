import { useState } from 'react';
import { View, Text, TextInput, Pressable, ActivityIndicator, ScrollView } from 'react-native';
import type { ComponentProps } from 'react';
import { api, ApiError, setAccessToken, setRefreshToken } from '../lib/api';
import * as session from '../lib/session';

export default function RegistroScreen({
  onRegistroExitoso,
  onVolver,
}: {
  onRegistroExitoso: () => void;
  onVolver: () => void;
}) {
  const [nombre, setNombre] = useState('');
  const [telefono, setTelefono] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [cargando, setCargando] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function registrar() {
    setCargando(true);
    setError(null);
    try {
      const respuesta = await api.register({
        nombre,
        telefono,
        email: email.trim() ? email.trim() : undefined,
        password,
        rol: 'jugador',
      });
      setAccessToken(respuesta.accessToken);
      setRefreshToken(respuesta.refreshToken);
      await session.guardarSesion({
        accessToken: respuesta.accessToken,
        refreshToken: respuesta.refreshToken,
      });
      onRegistroExitoso();
    } catch (err) {
      setError(
        err instanceof ApiError && err.status === 409
          ? 'Ese teléfono o correo ya está registrado.'
          : 'No pudimos crear la cuenta. Intenta de nuevo.',
      );
    } finally {
      setCargando(false);
    }
  }

  const formularioValido = nombre.trim().length > 0 && telefono.trim().length > 0 && password.length >= 8;

  return (
    <ScrollView className="flex-1 bg-surface-dark" contentContainerClassName="px-7 py-10">
      <Pressable onPress={onVolver}>
        <Text className="font-medium text-brand">← Volver</Text>
      </Pressable>

      <Text className="mt-4 text-2xl font-extrabold text-white">Crear cuenta</Text>
      <Text className="text-xs text-ink-subtle">Regístrate para reservar canchas.</Text>

      <View className="mt-6">
        <Campo label="Nombre" value={nombre} onChangeText={setNombre} placeholder="Tu nombre completo" />
        <Campo
          label="Teléfono"
          value={telefono}
          onChangeText={setTelefono}
          placeholder="+57 300 000 0000"
          keyboardType="phone-pad"
        />
        <Campo
          label="Correo (opcional)"
          value={email}
          onChangeText={setEmail}
          placeholder="tucorreo@ejemplo.com"
          keyboardType="email-address"
          autoCapitalize="none"
        />
        <Campo
          label="Contraseña"
          value={password}
          onChangeText={setPassword}
          placeholder="Mínimo 8 caracteres"
          secureTextEntry
        />
      </View>

      {error && <Text className="mt-4 text-sm text-red-400">{error}</Text>}

      {cargando ? (
        <ActivityIndicator className="mt-6" color="#22c55e" />
      ) : (
        <Pressable
          className="mt-6 h-14 items-center justify-center rounded-2xl bg-brand"
          onPress={registrar}
          disabled={!formularioValido}
        >
          <Text className="text-base font-extrabold text-surface-dark">Crear cuenta</Text>
        </Pressable>
      )}
    </ScrollView>
  );
}

function Campo({ label, ...inputProps }: { label: string } & ComponentProps<typeof TextInput>) {
  return (
    <View className="mt-4">
      <Text className="text-xs font-bold uppercase tracking-wide text-ink-subtle">{label}</Text>
      <TextInput
        placeholderTextColor="#64748b"
        className="mt-1.5 h-12 rounded-2xl border border-white/10 bg-white/5 px-4 text-sm text-ink-light"
        {...inputProps}
      />
    </View>
  );
}
