// Mock de expo-location para e2e/: siempre concede permiso y devuelve una posición fija
// (Bogotá), evitando depender de GPS real bajo Jest/Node.
export async function requestForegroundPermissionsAsync() {
  return { status: 'granted' };
}

export async function getCurrentPositionAsync() {
  return { coords: { latitude: 4.65, longitude: -74.05 } };
}
