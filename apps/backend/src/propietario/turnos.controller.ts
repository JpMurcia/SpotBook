import { Body, Controller, Param, Post, Req, UseGuards } from '@nestjs/common';
import type { Request } from 'express';
import { BloquearTurnoInput } from '@spotbook/shared-types';
import { JwtAuthGuard, type AuthUser } from '../common/guards/jwt-auth.guard';
import { Roles } from '../common/guards/roles.decorator';
import { RolesGuard } from '../common/guards/roles.guard';
import { ZodValidationPipe } from '../common/zod-validation.pipe';
import { TurnosService } from './turnos.service';

interface AuthedRequest extends Request {
  user: AuthUser;
}

@Controller('canchas')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('propietario')
export class TurnosController {
  constructor(private readonly turnosService: TurnosService) {}

  @Post(':id/turnos/bloqueo')
  bloquear(
    @Req() req: AuthedRequest,
    @Param('id') canchaId: string,
    @Body(new ZodValidationPipe(BloquearTurnoInput)) body: BloquearTurnoInput,
  ) {
    return this.turnosService.bloquear(req.user.sub, canchaId, body);
  }
}
