import { Body, Controller, Get, Param, Patch, Query, Req, UseGuards } from '@nestjs/common';
import type { Request } from 'express';
import { ResolverSolicitudCancelacionInput } from '@spotbook/shared-types';
import type { EstadoSolicitudCancelacion } from '@spotbook/shared-types';
import { JwtAuthGuard, type AuthUser } from '../common/guards/jwt-auth.guard';
import { Roles } from '../common/guards/roles.decorator';
import { RolesGuard } from '../common/guards/roles.guard';
import { ZodValidationPipe } from '../common/zod-validation.pipe';
import { SolicitudesCancelacionService } from './solicitudes-cancelacion.service';

interface AuthedRequest extends Request {
  user: AuthUser;
}

@Controller('solicitudes-cancelacion')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('propietario')
export class SolicitudesCancelacionController {
  constructor(private readonly solicitudesService: SolicitudesCancelacionService) {}

  @Get()
  listar(@Req() req: AuthedRequest, @Query('estado') estado?: EstadoSolicitudCancelacion) {
    return this.solicitudesService.listar(req.user.sub, estado);
  }

  @Patch(':id')
  resolver(
    @Req() req: AuthedRequest,
    @Param('id') id: string,
    @Body(new ZodValidationPipe(ResolverSolicitudCancelacionInput))
    body: ResolverSolicitudCancelacionInput,
  ) {
    return this.solicitudesService.resolver(req.user.sub, id, body);
  }
}
