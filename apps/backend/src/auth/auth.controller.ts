import { Body, Controller, HttpCode, HttpStatus, Post } from '@nestjs/common';
import { ApiBody, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import { AuthResponse, LoginInput, RegisterInput } from '@spotbook/shared-types';
import { AUTH_THROTTLE_LIMIT } from '../common/throttler.config';
import { ZodValidationPipe } from '../common/zod-validation.pipe';
import { zodSchema } from '../common/swagger-zod.util';
import { AuthService } from './auth.service';

const AUTH_THROTTLE = { default: { limit: AUTH_THROTTLE_LIMIT, ttl: 60000 } };

@ApiTags('auth')
@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Post('register')
  @Throttle(AUTH_THROTTLE)
  @ApiOperation({ summary: 'Registrar un nuevo usuario (jugador o propietario)' })
  @ApiBody({ schema: zodSchema(RegisterInput) })
  @ApiResponse({ status: 201, description: 'Usuario creado', schema: zodSchema(AuthResponse) })
  @ApiResponse({ status: 400, description: 'Datos inválidos' })
  @ApiResponse({ status: 409, description: 'Teléfono o email ya registrado' })
  register(@Body(new ZodValidationPipe(RegisterInput)) body: RegisterInput) {
    return this.authService.register(body);
  }

  @Post('login')
  @HttpCode(HttpStatus.OK)
  @Throttle(AUTH_THROTTLE)
  @ApiOperation({ summary: 'Iniciar sesión con teléfono o email' })
  @ApiBody({ schema: zodSchema(LoginInput) })
  @ApiResponse({ status: 200, description: 'Login exitoso', schema: zodSchema(AuthResponse) })
  @ApiResponse({ status: 401, description: 'Credenciales inválidas' })
  login(@Body(new ZodValidationPipe(LoginInput)) body: LoginInput) {
    return this.authService.login(body);
  }

  @Post('refresh')
  @ApiOperation({ summary: 'Renovar el access token a partir de un refresh token vigente' })
  @ApiBody({
    schema: {
      type: 'object',
      required: ['refreshToken'],
      properties: { refreshToken: { type: 'string' } },
    },
  })
  @ApiResponse({
    status: 200,
    description: 'Access token renovado',
    schema: { type: 'object', properties: { accessToken: { type: 'string' } } },
  })
  @ApiResponse({ status: 401, description: 'Refresh token inválido o expirado' })
  refresh(@Body('refreshToken') refreshToken: string) {
    return this.authService.refresh(refreshToken);
  }
}
