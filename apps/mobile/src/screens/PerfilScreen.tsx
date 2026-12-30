import { View, Text, Pressable } from 'react-native';
import type { Usuario } from '@spotbook/shared-types';

const ROL_LABEL: Record<string, string> = {
  jugador: 'Jugador',
  propietario: 'Propietario',
  superadmin: 'SuperAdmin',
};

export default function PerfilScreen({
  usuario,
  onCerrarSesion,
}: {
  usuario: Usuario;
  onCerrarSesion: () => void;
}) {
  return (
    <View className="flex-1 bg-white px-6 pt-8">
      <View className="items-center">
        <View className="h-20 w-20 items-center justify-center rounded-full bg-surface-dark">
          <Text className="text-2xl font-extrabold text-brand">
            {usuario.nombre
              .split(' ')
              .map((p) => p[0])
              .slice(0, 2)
              .join('')
              .toUpperCase()}
          </Text>
        </View>
        <Text className="mt-3 text-xl font-bold text-slate-900">{usuario.nombre}</Text>
        <Text className="text-sm font-medium text-brand-dark">
          {ROL_LABEL[usuario.rol] ?? usuario.rol}
        </Text>
      </View>

      <View className="mt-8 rounded-2xl border border-slate-200 bg-surface-light p-4">
        <Text className="text-xs font-bold uppercase tracking-wide text-slate-400">Teléfono</Text>
        <Text className="mt-1 text-sm font-semibold text-slate-900">{usuario.telefono}</Text>
        {usuario.email && (
          <>
            <Text className="mt-3 text-xs font-bold uppercase tracking-wide text-slate-400">Correo</Text>
            <Text className="mt-1 text-sm font-semibold text-slate-900">{usuario.email}</Text>
          </>
        )}
      </View>

      <Pressable accessibilityRole="button"
        onPress={onCerrarSesion}
        className="mt-8 h-12 items-center justify-center rounded-2xl border border-red-200 bg-red-50"
      >
        <Text className="font-bold text-red-600">Cerrar sesión</Text>
      </Pressable>
    </View>
  );
}
