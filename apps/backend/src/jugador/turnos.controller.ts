import { Controller, Get, Param, Query } from '@nestjs/common';
import { ApiOperation, ApiParam, ApiQuery, ApiResponse, ApiTags } from '@nestjs/swagger';
import { Turno } from '@spotbook/shared-types';
import { zodSchema } from '../common/swagger-zod.util';
import { TurnosService } from './turnos.service';

@ApiTags('jugador')
@Controller('canchas')
export class TurnosController {
  constructor(private readonly turnosService: TurnosService) {}

  @Get(':id/turnos')
  @ApiOperation({ summary: 'Listar los turnos de una cancha en una fecha dada' })
  @ApiParam({ name: 'id', description: 'ID de la cancha' })
  @ApiQuery({ name: 'fecha', description: 'Fecha en formato YYYY-MM-DD' })
  @ApiResponse({
    status: 200,
    description: 'Turnos del día (disponible/reservado/bloqueado)',
    schema: { type: 'array', items: zodSchema(Turno) },
  })
  listar(@Param('id') id: string, @Query('fecha') fecha: string) {
    return this.turnosService.listarPorCanchaYFecha(id, fecha);
  }
}
