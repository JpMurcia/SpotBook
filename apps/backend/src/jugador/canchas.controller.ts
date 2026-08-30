import { Controller, Get, Query } from '@nestjs/common';
import { BuscarCanchasQuery } from '@spotbook/shared-types';
import { ZodValidationPipe } from '../common/zod-validation.pipe';
import { CanchasService } from './canchas.service';

@Controller('canchas')
export class CanchasController {
  constructor(private readonly canchasService: CanchasService) {}

  @Get('search')
  buscar(@Query(new ZodValidationPipe(BuscarCanchasQuery)) query: BuscarCanchasQuery) {
    return this.canchasService.buscar(query);
  }
}
