import { useState, type ComponentProps } from 'react';
import { View, Text, TextInput, Pressable } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { INDICATIVO } from '../lib/telefono';

/** Campo de formulario sobre fondo oscuro, con indicativo y "ver contraseña" opcionales. */
export default function Campo({
  label,
  indicativo,
  ayuda,
  secreto,
  ...inputProps
}: {
  label: string;
  indicativo?: boolean;
  ayuda?: string;
  secreto?: boolean;
} & ComponentProps<typeof TextInput>) {
  const [visible, setVisible] = useState(false);
  return (
    <View className="mt-4">
      <Text className="text-xs font-bold uppercase tracking-wide text-ink-subtle">{label}</Text>
      <View className="mt-1.5 h-14 flex-row items-center rounded-2xl border border-white/10 bg-white/5 px-4">
        {indicativo && (
          <Text className="mr-3 border-r border-white/15 pr-3 text-base font-bold text-ink-light">
            {INDICATIVO}
          </Text>
        )}
        <TextInput
          accessibilityLabel={label}
          placeholderTextColor="#64748b"
          secureTextEntry={secreto && !visible}
          autoCapitalize={secreto ? 'none' : undefined}
          className="h-14 flex-1 text-base text-ink-light"
          {...inputProps}
        />
        {secreto && (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={visible ? 'Ocultar contraseña' : 'Ver contraseña'}
            onPress={() => setVisible(!visible)}
            className="h-12 w-12 items-center justify-center"
          >
            <Ionicons name={visible ? 'eye-off-outline' : 'eye-outline'} size={22} color="#94a3b8" />
          </Pressable>
        )}
      </View>
      {ayuda && <Text className="mt-1 text-xs text-ink-subtle">{ayuda}</Text>}
    </View>
  );
}
