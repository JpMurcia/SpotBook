import { Controller, Get, Query } from '@nestjs/common';
import { ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { BuscarCanchasQuery, CanchaConDistancia } from '@spotbook/shared-types';
import { ZodValidationPipe } from '../common/zod-validation.pipe';
import { zodSchema } from '../common/swagger-zod.util';
import { CanchasService } from './canchas.service';

@ApiTags('jugador')
@Controller('canchas')
export class CanchasController {
  constructor(private readonly canchasService: CanchasService) {}

  @Get('search')
  @ApiOperation({
    summary:
      'Buscar canchas cercanas por geolocalización (ST_DWithin), opcionalmente filtradas por texto libre (`q`) sobre nombre/dirección del local',
  })
  @ApiResponse({
    status: 200,
    description: 'Canchas ordenadas por distancia',
    schema: { type: 'array', items: zodSchema(CanchaConDistancia) },
  })
  @ApiResponse({ status: 400, description: 'Parámetros de búsqueda inválidos' })
  buscar(@Query(new ZodValidationPipe(BuscarCanchasQuery)) query: BuscarCanchasQuery) {
    return this.canchasService.buscar(query);
  }
}
