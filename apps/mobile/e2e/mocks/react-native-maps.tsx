// Mock de react-native-maps para e2e/: no hay motor de mapas nativo bajo Jest/Node. MapView se
// reduce a un contenedor; Marker se reduce a un Pressable con el título como texto accesible, para
// que los steps puedan ubicarlo con getByText/fireEvent.press (equivalente a "tocar el marker").
import React from 'react';
import { Pressable, Text, View } from 'react-native';

export function Marker({
  title,
  onPress,
  children,
}: {
  children?: React.ReactNode;
  title?: string;
  description?: string;
  coordinate?: { latitude: number; longitude: number };
  pinColor?: string;
  onPress?: () => void;
}) {
  return (
    <Pressable onPress={onPress} accessibilityRole="button">
      <Text>{title}</Text>
      {children}
    </Pressable>
  );
}

export default function MapView({ children }: { children?: React.ReactNode; style?: unknown; initialRegion?: unknown }) {
  return <View>{children}</View>;
}
