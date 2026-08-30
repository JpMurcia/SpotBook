import { Controller, Get, Param, Query } from '@nestjs/common';
import { TurnosService } from './turnos.service';

@Controller('canchas')
export class TurnosController {
  constructor(private readonly turnosService: TurnosService) {}

  @Get(':id/turnos')
  listar(@Param('id') id: string, @Query('fecha') fecha: string) {
    return this.turnosService.listarPorCanchaYFecha(id, fecha);
  }
}
