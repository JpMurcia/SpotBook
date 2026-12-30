import { useState } from 'react';
import { View, Text, TextInput, Pressable, ActivityIndicator, ScrollView } from 'react-native';
import type { ComponentProps } from 'react';
import type { RegisterInput, Usuario } from '@spotbook/shared-types';
import { api, ApiError, setAccessToken, setRefreshToken } from '../lib/api';
import * as session from '../lib/session';

type RolRegistro = RegisterInput['rol'];

const ROLES: { valor: RolRegistro; label: string }[] = [
  { valor: 'jugador', label: 'Jugador' },
  { valor: 'propietario', label: 'Propietario de un local' },
];

export default function RegistroScreen({
  onRegistroExitoso,
  onVolver,
}: {
  onRegistroExitoso: (usuario: Usuario) => void;
  onVolver: () => void;
}) {
  const [nombre, setNombre] = useState('');
  const [telefono, setTelefono] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [rol, setRol] = useState<RolRegistro>('jugador');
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
        rol,
      });
      setAccessToken(respuesta.accessToken);
      setRefreshToken(respuesta.refreshToken);
      await session.guardarSesion({
        accessToken: respuesta.accessToken,
        refreshToken: respuesta.refreshToken,
        usuario: respuesta.usuario,
      });
      onRegistroExitoso(respuesta.usuario);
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
      <Pressable accessibilityRole="button" onPress={onVolver} className="min-h-12 justify-center">
        <Text className="font-medium text-brand">← Volver</Text>
      </Pressable>

      <Text className="mt-4 text-2xl font-extrabold text-white">Crear cuenta</Text>
      <Text className="text-xs text-ink-subtle">Regístrate para reservar canchas.</Text>

      <View className="mt-6">
        <Text className="text-xs font-bold uppercase tracking-wide text-ink-subtle">
          Quiero registrarme como
        </Text>
        <View className="mt-1.5 flex-row gap-2">
          {ROLES.map((opcion) => (
            <Pressable accessibilityRole="button"
              key={opcion.valor}
              accessibilityState={{ selected: rol === opcion.valor }}
              onPress={() => setRol(opcion.valor)}
              className={`flex-1 items-center rounded-2xl border px-3 py-3 ${
                rol === opcion.valor ? 'border-brand bg-brand/15' : 'border-white/10 bg-white/5'
              }`}
            >
              <Text
                className={`text-xs font-bold ${rol === opcion.valor ? 'text-brand' : 'text-ink-subtle'}`}
              >
                {opcion.label}
              </Text>
            </Pressable>
          ))}
        </View>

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
        <Pressable accessibilityRole="button"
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
