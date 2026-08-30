import { Body, Controller, Get, Param, Post, Req, UseGuards } from '@nestjs/common';
import type { Request } from 'express';
import { CrearReservaInput, CrearSolicitudCancelacionInput } from '@spotbook/shared-types';
import { JwtAuthGuard, type AuthUser } from '../common/guards/jwt-auth.guard';
import { Roles } from '../common/guards/roles.decorator';
import { RolesGuard } from '../common/guards/roles.guard';
import { ZodValidationPipe } from '../common/zod-validation.pipe';
import { ReservasService } from './reservas.service';

interface AuthedRequest extends Request {
  user: AuthUser;
}

@Controller('reservas')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('jugador')
export class ReservasController {
  constructor(private readonly reservasService: ReservasService) {}

  @Post()
  crear(
    @Req() req: AuthedRequest,
    @Body(new ZodValidationPipe(CrearReservaInput)) body: CrearReservaInput,
  ) {
    return this.reservasService.crear(req.user.sub, body);
  }

  @Get('me')
  misReservas(@Req() req: AuthedRequest) {
    return this.reservasService.misReservas(req.user.sub);
  }

  @Post(':id/solicitudes-cancelacion')
  solicitarCancelacion(
    @Req() req: AuthedRequest,
    @Param('id') id: string,
    @Body(new ZodValidationPipe(CrearSolicitudCancelacionInput)) body: CrearSolicitudCancelacionInput,
  ) {
    return this.reservasService.solicitarCancelacion(req.user.sub, id, body);
  }
}
