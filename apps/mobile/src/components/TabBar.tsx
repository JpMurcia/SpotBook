import { Text, Pressable, View } from 'react-native';

export type Pestana = 'inicio' | 'buscar' | 'reservas' | 'perfil';

const ITEMS: { id: Pestana; icon: string; label: string }[] = [
  { id: 'inicio', icon: '🏠', label: 'Inicio' },
  { id: 'buscar', icon: '🔍', label: 'Buscar' },
  { id: 'reservas', icon: '📅', label: 'Reservas' },
  { id: 'perfil', icon: '👤', label: 'Perfil' },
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
            <Text className="text-lg">{item.icon}</Text>
            <Text className={`text-[10px] font-bold ${on ? 'text-brand-dark' : 'text-slate-400'}`}>
              {item.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}
