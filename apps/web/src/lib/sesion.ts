const TOKEN_KEY = 'spotbook_access_token';
const REFRESH_KEY = 'spotbook_refresh_token';
const USUARIO_KEY = 'spotbook_usuario';

export interface UsuarioSesion {
  nombre: string;
  rol: string;
}

function leer(clave: string): string | null {
  if (typeof window === 'undefined') return null;
  return window.localStorage.getItem(clave);
}

export const getToken = () => leer(TOKEN_KEY);
export const getRefreshToken = () => leer(REFRESH_KEY);

export function leerUsuario(): UsuarioSesion | null {
  try {
    return JSON.parse(leer(USUARIO_KEY) ?? 'null');
  } catch {
    return null;
  }
}

export function setToken(token: string) {
  window.localStorage.setItem(TOKEN_KEY, token);
}

export function guardarSesion(datos: {
  accessToken: string;
  refreshToken: string;
  usuario: UsuarioSesion;
}) {
  setToken(datos.accessToken);
  window.localStorage.setItem(REFRESH_KEY, datos.refreshToken);
  const { nombre, rol } = datos.usuario;
  window.localStorage.setItem(USUARIO_KEY, JSON.stringify({ nombre, rol }));
}

export function borrarSesion() {
  for (const clave of [TOKEN_KEY, REFRESH_KEY, USUARIO_KEY]) window.localStorage.removeItem(clave);
}

/** Pantalla de inicio de cada rol con panel web; los demás roles no tienen. */
export const INICIO_POR_ROL: Record<string, string> = {
  propietario: '/propietario/locales',
  superadmin: '/admin/locales',
};
