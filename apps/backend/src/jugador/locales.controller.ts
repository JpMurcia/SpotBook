import { Controller, Get, Param, Post } from '@nestjs/common';
import { ApiOperation, ApiParam, ApiResponse, ApiTags } from '@nestjs/swagger';
import { RegistrarVisitaResponse } from '@spotbook/shared-types';
import { zodSchema } from '../common/swagger-zod.util';
import { LocalesService } from './locales.service';

@ApiTags('jugador')
@Controller('locales')
export class LocalesController {
  constructor(private readonly localesService: LocalesService) {}

  @Get(':id')
  @ApiOperation({ summary: 'Detalle público de un local (fotos, servicios, canchas)' })
  @ApiParam({ name: 'id', description: 'ID del local' })
  @ApiResponse({ status: 200, description: 'Detalle del local, con ubicación (lat/lng) y contacto' })
  @ApiResponse({ status: 404, description: 'Local no encontrado' })
  obtenerDetalle(@Param('id') id: string) {
    return this.localesService.obtenerDetalle(id);
  }

  @Post(':id/visitas')
  @ApiOperation({ summary: 'Registrar una visita a la página pública del local' })
  @ApiParam({ name: 'id', description: 'ID del local' })
  @ApiResponse({ status: 201, description: 'Visita registrada', schema: zodSchema(RegistrarVisitaResponse) })
  @ApiResponse({ status: 404, description: 'Local no encontrado' })
  registrarVisita(@Param('id') id: string) {
    return this.localesService.registrarVisita(id);
  }
}
