import { ConflictException, Inject, Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as argon2 from 'argon2';
import { eq, or } from 'drizzle-orm';
import { usuarios, type Db } from '@spotbook/database';
import type { AuthResponse, LoginInput, RegisterInput } from '@spotbook/shared-types';
import { DB } from '../common/database.module';
import { getJwtRefreshSecret } from '../common/jwt-secrets';

const REFRESH_SECRET = getJwtRefreshSecret();

@Injectable()
export class AuthService {
  constructor(
    @Inject(DB) private readonly db: Db,
    private readonly jwtService: JwtService,
  ) {}

  async register(input: RegisterInput): Promise<AuthResponse> {
    const existing = await this.db
      .select()
      .from(usuarios)
      .where(or(eq(usuarios.telefono, input.telefono), eq(usuarios.email, input.email ?? '')))
      .limit(1);

    if (existing.length > 0) {
      throw new ConflictException('El teléfono o email ya está registrado');
    }

    const passwordHash = await argon2.hash(input.password);
    const [usuario] = await this.db
      .insert(usuarios)
      .values({
        nombre: input.nombre,
        telefono: input.telefono,
        email: input.email ?? null,
        passwordHash,
        rol: input.rol,
      })
      .returning();

    return this.issueTokens(usuario);
  }

  async login(input: LoginInput): Promise<AuthResponse> {
    const [usuario] = await this.db
      .select()
      .from(usuarios)
      .where(
        or(eq(usuarios.telefono, input.identificador), eq(usuarios.email, input.identificador)),
      )
      .limit(1);

    if (!usuario || !(await argon2.verify(usuario.passwordHash, input.password))) {
      throw new UnauthorizedException('Credenciales inválidas');
    }

    return this.issueTokens(usuario);
  }

  async refresh(refreshToken: string): Promise<{ accessToken: string }> {
    try {
      const payload = await this.jwtService.verifyAsync<{ sub: string; rol: string }>(
        refreshToken,
        { secret: REFRESH_SECRET },
      );
      const accessToken = await this.jwtService.signAsync(
        { sub: payload.sub, rol: payload.rol },
        { expiresIn: '15m' },
      );
      return { accessToken };
    } catch {
      throw new UnauthorizedException('Refresh token inválido o expirado');
    }
  }

  private async issueTokens(usuario: typeof usuarios.$inferSelect): Promise<AuthResponse> {
    const payload = { sub: usuario.id, rol: usuario.rol };
    const accessToken = await this.jwtService.signAsync(payload, { expiresIn: '15m' });
    const refreshToken = await this.jwtService.signAsync(payload, {
      secret: REFRESH_SECRET,
      expiresIn: '30d',
    });

    return {
      usuario: {
        id: usuario.id,
        rol: usuario.rol,
        nombre: usuario.nombre,
        telefono: usuario.telefono,
        email: usuario.email,
        createdAt: usuario.createdAt,
      },
      accessToken,
      refreshToken,
    };
  }
}
