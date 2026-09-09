import { z } from 'zod';
import { RolUsuario } from './enums';

export const Usuario = z.object({
  id: z.string().uuid(),
  rol: RolUsuario,
  nombre: z.string().min(1),
  telefono: z.string().min(7),
  email: z.string().email().nullable(),
  createdAt: z.coerce.date(),
});
export type Usuario = z.infer<typeof Usuario>;

/** Propietario con conteos agregados, para el panel SuperAdmin (control de propietarios). */
export const PropietarioConResumen = Usuario.extend({
  totalLocales: z.number().int().nonnegative(),
  totalCanchas: z.number().int().nonnegative(),
  totalReservas: z.number().int().nonnegative(),
});
export type PropietarioConResumen = z.infer<typeof PropietarioConResumen>;

export const RegisterInput = z.object({
  nombre: z.string().min(1),
  telefono: z.string().min(7),
  email: z.string().email().optional(),
  password: z.string().min(8),
  rol: z.enum(['jugador', 'propietario']),
});
export type RegisterInput = z.infer<typeof RegisterInput>;

export const LoginInput = z.object({
  identificador: z.string().min(1).describe('telefono o email'),
  password: z.string().min(1),
});
export type LoginInput = z.infer<typeof LoginInput>;

export const AuthResponse = z.object({
  usuario: Usuario,
  accessToken: z.string(),
  refreshToken: z.string(),
});
export type AuthResponse = z.infer<typeof AuthResponse>;
