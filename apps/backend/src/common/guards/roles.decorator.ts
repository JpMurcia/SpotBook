import { SetMetadata } from '@nestjs/common';
import type { RolUsuario } from '@spotbook/shared-types';

export const ROLES_KEY = 'roles';
export const Roles = (...roles: RolUsuario[]) => SetMetadata(ROLES_KEY, roles);
