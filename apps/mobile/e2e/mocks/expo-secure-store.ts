// Mock en memoria de expo-secure-store para los tests de e2e/ (no hay Keychain/Keystore real
// disponible bajo Jest/Node). Registrado vía moduleNameMapper en e2e/jest.config.js.
const almacen = new Map<string, string>();

export async function setItemAsync(key: string, value: string): Promise<void> {
  almacen.set(key, value);
}

export async function getItemAsync(key: string): Promise<string | null> {
  return almacen.get(key) ?? null;
}

export async function deleteItemAsync(key: string): Promise<void> {
  almacen.delete(key);
}

/** Solo para steps de test: inspeccionar/limpiar el almacén entre escenarios. */
export function _almacenParaTests() {
  return almacen;
}
