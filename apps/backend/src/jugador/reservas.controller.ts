import { Body, Controller, Get, Param, Post, Req, UseGuards } from '@nestjs/common';
import type { Request } from 'express';
import { ApiBearerAuth, ApiBody, ApiOperation, ApiParam, ApiResponse, ApiTags } from '@nestjs/swagger';
import {
  CrearReservaInput,
  CrearReservaResponse,
  CrearSolicitudCancelacionInput,
  ReservaPropia,
  SolicitudCancelacion,
} from '@spotbook/shared-types';
import { JwtAuthGuard, type AuthUser } from '../common/guards/jwt-auth.guard';
import { Roles } from '../common/guards/roles.decorator';
import { RolesGuard } from '../common/guards/roles.guard';
import { ZodValidationPipe } from '../common/zod-validation.pipe';
import { zodSchema } from '../common/swagger-zod.util';
import { ReservasService } from './reservas.service';

interface AuthedRequest extends Request {
  user: AuthUser;
}

@ApiTags('jugador')
@ApiBearerAuth('accessToken')
@ApiResponse({ status: 401, description: 'No autenticado' })
@ApiResponse({ status: 403, description: 'Rol distinto de jugador' })
@Controller('reservas')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('jugador')
export class ReservasController {
  constructor(private readonly reservasService: ReservasService) {}

  @Post()
  @ApiOperation({ summary: 'Reservar un turno disponible (genera el enlace de WhatsApp)' })
  @ApiBody({ schema: zodSchema(CrearReservaInput) })
  @ApiResponse({ status: 201, description: 'Reserva creada', schema: zodSchema(CrearReservaResponse) })
  @ApiResponse({ status: 404, description: 'Turno inexistente o de un local sin aprobar' })
  @ApiResponse({ status: 409, description: 'El turno ya fue reservado o ya pasó' })
  crear(
    @Req() req: AuthedRequest,
    @Body(new ZodValidationPipe(CrearReservaInput)) body: CrearReservaInput,
  ) {
    return this.reservasService.crear(req.user.sub, body);
  }

  @Get('me')
  @ApiOperation({ summary: 'Listar mis reservas, con local/cancha/fecha/hora ya resueltos' })
  @ApiResponse({ status: 200, description: 'Reservas del jugador autenticado', schema: { type: 'array', items: zodSchema(ReservaPropia) } })
  misReservas(@Req() req: AuthedRequest) {
    return this.reservasService.misReservas(req.user.sub);
  }

  @Post(':id/solicitudes-cancelacion')
  @ApiOperation({ summary: 'Solicitar la cancelación de una reserva propia' })
  @ApiParam({ name: 'id', description: 'ID de la reserva' })
  @ApiBody({ schema: zodSchema(CrearSolicitudCancelacionInput) })
  @ApiResponse({ status: 201, description: 'Solicitud creada', schema: zodSchema(SolicitudCancelacion) })
  @ApiResponse({ status: 409, description: 'Reserva cancelada, turno pasado o solicitud ya pendiente' })
  solicitarCancelacion(
    @Req() req: AuthedRequest,
    @Param('id') id: string,
    @Body(new ZodValidationPipe(CrearSolicitudCancelacionInput)) body: CrearSolicitudCancelacionInput,
  ) {
    return this.reservasService.solicitarCancelacion(req.user.sub, id, body);
  }
}
