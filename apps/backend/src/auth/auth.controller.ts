import { Body, Controller, HttpCode, HttpStatus, Post } from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import { LoginInput, RegisterInput } from '@spotbook/shared-types';
import { AUTH_THROTTLE_LIMIT } from '../common/throttler.config';
import { ZodValidationPipe } from '../common/zod-validation.pipe';
import { AuthService } from './auth.service';

const AUTH_THROTTLE = { default: { limit: AUTH_THROTTLE_LIMIT, ttl: 60000 } };

@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Post('register')
  @Throttle(AUTH_THROTTLE)
  register(@Body(new ZodValidationPipe(RegisterInput)) body: RegisterInput) {
    return this.authService.register(body);
  }

  @Post('login')
  @HttpCode(HttpStatus.OK)
  @Throttle(AUTH_THROTTLE)
  login(@Body(new ZodValidationPipe(LoginInput)) body: LoginInput) {
    return this.authService.login(body);
  }

  @Post('refresh')
  refresh(@Body('refreshToken') refreshToken: string) {
    return this.authService.refresh(refreshToken);
  }
}
