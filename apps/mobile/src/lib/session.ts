import * as SecureStore from 'expo-secure-store';

const ACCESS_TOKEN_KEY = 'spotbook_access_token';
const REFRESH_TOKEN_KEY = 'spotbook_refresh_token';
const USUARIO_KEY = 'spotbook_usuario';

export interface UsuarioSesion {
  nombre: string;
  telefono: string;
  rol: string;
}

export interface Sesion {
  accessToken: string;
  refreshToken: string;
  usuario?: UsuarioSesion;
}

export async function guardarSesion(sesion: Sesion): Promise<void> {
  await SecureStore.setItemAsync(ACCESS_TOKEN_KEY, sesion.accessToken);
  await SecureStore.setItemAsync(REFRESH_TOKEN_KEY, sesion.refreshToken);
  if (sesion.usuario) {
    await SecureStore.setItemAsync(USUARIO_KEY, JSON.stringify(sesion.usuario));
  }
}

export async function leerSesion(): Promise<Sesion | null> {
  const [accessToken, refreshToken, usuarioRaw] = await Promise.all([
    SecureStore.getItemAsync(ACCESS_TOKEN_KEY),
    SecureStore.getItemAsync(REFRESH_TOKEN_KEY),
    SecureStore.getItemAsync(USUARIO_KEY),
  ]);
  if (!accessToken || !refreshToken) return null;
  return { accessToken, refreshToken, usuario: usuarioRaw ? JSON.parse(usuarioRaw) : undefined };
}

export async function borrarSesion(): Promise<void> {
  await SecureStore.deleteItemAsync(ACCESS_TOKEN_KEY);
  await SecureStore.deleteItemAsync(REFRESH_TOKEN_KEY);
  await SecureStore.deleteItemAsync(USUARIO_KEY);
}
