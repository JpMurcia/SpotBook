import { Body, Controller, Get, Param, Patch, Query, Req, UseGuards } from '@nestjs/common';
import type { Request } from 'express';
import { ApiBearerAuth, ApiBody, ApiOperation, ApiParam, ApiQuery, ApiResponse, ApiTags } from '@nestjs/swagger';
import {
  ResolverSolicitudCancelacionInput,
  SolicitudCancelacion,
  SolicitudCancelacionConDetalle,
} from '@spotbook/shared-types';
import type { EstadoSolicitudCancelacion } from '@spotbook/shared-types';
import { JwtAuthGuard, type AuthUser } from '../common/guards/jwt-auth.guard';
import { Roles } from '../common/guards/roles.decorator';
import { RolesGuard } from '../common/guards/roles.guard';
import { ZodValidationPipe } from '../common/zod-validation.pipe';
import { zodSchema } from '../common/swagger-zod.util';
import { SolicitudesCancelacionService } from './solicitudes-cancelacion.service';

interface AuthedRequest extends Request {
  user: AuthUser;
}

@ApiTags('propietario')
@ApiBearerAuth('accessToken')
@ApiResponse({ status: 401, description: 'No autenticado' })
@ApiResponse({ status: 403, description: 'Rol distinto de propietario' })
@Controller('solicitudes-cancelacion')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('propietario')
export class SolicitudesCancelacionController {
  constructor(private readonly solicitudesService: SolicitudesCancelacionService) {}

  @Get()
  @ApiOperation({ summary: 'Listar solicitudes de cancelación de mis locales' })
  @ApiQuery({ name: 'estado', required: false, enum: ['pendiente', 'aprobada', 'rechazada'] })
  @ApiResponse({ status: 200, description: 'Solicitudes', schema: { type: 'array', items: zodSchema(SolicitudCancelacionConDetalle) } })
  listar(@Req() req: AuthedRequest, @Query('estado') estado?: EstadoSolicitudCancelacion) {
    return this.solicitudesService.listar(req.user.sub, estado);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Aprobar o rechazar una solicitud de cancelación (aprobar libera el turno)' })
  @ApiParam({ name: 'id', description: 'ID de la solicitud' })
  @ApiBody({ schema: zodSchema(ResolverSolicitudCancelacionInput) })
  @ApiResponse({ status: 200, description: 'Solicitud resuelta', schema: zodSchema(SolicitudCancelacion) })
  @ApiResponse({ status: 409, description: 'La solicitud ya fue resuelta' })
  resolver(
    @Req() req: AuthedRequest,
    @Param('id') id: string,
    @Body(new ZodValidationPipe(ResolverSolicitudCancelacionInput))
    body: ResolverSolicitudCancelacionInput,
  ) {
    return this.solicitudesService.resolver(req.user.sub, id, body);
  }
}
