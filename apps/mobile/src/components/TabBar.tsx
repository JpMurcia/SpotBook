import { Text, Pressable, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import type { ComponentProps } from 'react';

export type Pestana = 'inicio' | 'buscar' | 'reservas' | 'perfil';

const ITEMS: { id: Pestana; icon: ComponentProps<typeof Ionicons>['name']; label: string }[] = [
  { id: 'inicio', icon: 'home', label: 'Inicio' },
  { id: 'buscar', icon: 'search', label: 'Buscar' },
  { id: 'reservas', icon: 'calendar', label: 'Reservas' },
  { id: 'perfil', icon: 'person', label: 'Perfil' },
];

export default function TabBar({
  activa,
  onCambiar,
}: {
  activa: Pestana;
  onCambiar: (pestana: Pestana) => void;
}) {
  return (
    <View className="flex-row border-t border-slate-100 bg-white pb-2 pt-1.5">
      {ITEMS.map((item) => {
        const on = item.id === activa;
        return (
          <Pressable
            key={item.id}
            accessibilityRole="tab"
            accessibilityLabel={item.label}
            accessibilityState={{ selected: on }}
            onPress={() => onCambiar(item.id)}
            className="min-h-12 flex-1 items-center justify-center gap-1 py-1"
          >
            <Ionicons
              name={on ? item.icon : (`${item.icon}-outline` as typeof item.icon)}
              size={22}
              color={on ? '#16a34a' : '#64748b'}
            />
            <Text className={`text-xs font-bold ${on ? 'text-brand-dark' : 'text-slate-500'}`}>
              {item.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}
