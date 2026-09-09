import { Body, Controller, Delete, Param, Post, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiBody, ApiOperation, ApiParam, ApiResponse, ApiTags } from '@nestjs/swagger';
import { BloquearTurnoInput, GenerarTurnosInput, Turno } from '@spotbook/shared-types';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { Roles } from '../common/guards/roles.decorator';
import { RolesGuard } from '../common/guards/roles.guard';
import { ZodValidationPipe } from '../common/zod-validation.pipe';
import { zodSchema } from '../common/swagger-zod.util';
import { TurnosService } from './turnos.service';

@ApiTags('superadmin')
@ApiBearerAuth('accessToken')
@ApiResponse({ status: 401, description: 'No autenticado' })
@ApiResponse({ status: 403, description: 'Rol distinto de superadmin' })
@Controller('admin/canchas')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('superadmin')
export class TurnosController {
  constructor(private readonly turnosService: TurnosService) {}

  @Post(':id/turnos/generar')
  @ApiOperation({
    summary: 'Generar los turnos disponibles que falten en un rango horario, para cualquier cancha (control de agenda del SuperAdmin)',
  })
  @ApiParam({ name: 'id', description: 'ID de la cancha' })
  @ApiBody({ schema: zodSchema(GenerarTurnosInput) })
  @ApiResponse({
    status: 201,
    description: 'Turnos del día tras generar (incluye los ya existentes)',
    schema: { type: 'array', items: zodSchema(Turno) },
  })
  generar(@Param('id') canchaId: string, @Body(new ZodValidationPipe(GenerarTurnosInput)) body: GenerarTurnosInput) {
    return this.turnosService.generar(canchaId, body);
  }

  @Post(':id/turnos/bloqueo')
  @ApiOperation({ summary: 'Bloquear manualmente un turno de cualquier cancha' })
  @ApiParam({ name: 'id', description: 'ID de la cancha' })
  @ApiBody({ schema: zodSchema(BloquearTurnoInput) })
  @ApiResponse({ status: 201, description: 'Turno bloqueado', schema: zodSchema(Turno) })
  @ApiResponse({ status: 409, description: 'El turno ya estaba reservado' })
  bloquear(@Param('id') canchaId: string, @Body(new ZodValidationPipe(BloquearTurnoInput)) body: BloquearTurnoInput) {
    return this.turnosService.bloquear(canchaId, body);
  }

  @Delete(':id/turnos/:turnoId/bloqueo')
  @ApiOperation({ summary: 'Revertir un bloqueo manual de cualquier cancha, devolviendo el turno a disponible' })
  @ApiParam({ name: 'id', description: 'ID de la cancha' })
  @ApiParam({ name: 'turnoId', description: 'ID del turno bloqueado' })
  @ApiResponse({ status: 200, description: 'Turno liberado', schema: zodSchema(Turno) })
  @ApiResponse({ status: 409, description: 'El turno ya no estaba bloqueado' })
  liberar(@Param('id') canchaId: string, @Param('turnoId') turnoId: string) {
    return this.turnosService.liberar(canchaId, turnoId);
  }
}
