import { Controller, Get, Param } from '@nestjs/common';
import { ApiOperation, ApiParam, ApiResponse, ApiTags } from '@nestjs/swagger';
import { LocalesService } from './locales.service';

@ApiTags('jugador')
@Controller('locales')
export class LocalesController {
  constructor(private readonly localesService: LocalesService) {}

  @Get(':id')
  @ApiOperation({ summary: 'Detalle público de un local (fotos, servicios, canchas)' })
  @ApiParam({ name: 'id', description: 'ID del local' })
  @ApiResponse({ status: 200, description: 'Detalle del local' })
  @ApiResponse({ status: 404, description: 'Local no encontrado' })
  obtenerDetalle(@Param('id') id: string) {
    return this.localesService.obtenerDetalle(id);
  }
}
