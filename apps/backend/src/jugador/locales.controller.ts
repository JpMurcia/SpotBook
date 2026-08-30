import { Controller, Get, Param } from '@nestjs/common';
import { LocalesService } from './locales.service';

@Controller('locales')
export class LocalesController {
  constructor(private readonly localesService: LocalesService) {}

  @Get(':id')
  obtenerDetalle(@Param('id') id: string) {
    return this.localesService.obtenerDetalle(id);
  }
}
