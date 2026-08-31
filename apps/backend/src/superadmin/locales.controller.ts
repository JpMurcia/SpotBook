import { Body, Controller, Get, Param, Patch, Query, UseGuards } from '@nestjs/common';
import { ResolverAprobacionInput } from '@spotbook/shared-types';
import type { EstadoAprobacionLocal } from '@spotbook/shared-types';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { Roles } from '../common/guards/roles.decorator';
import { RolesGuard } from '../common/guards/roles.guard';
import { ZodValidationPipe } from '../common/zod-validation.pipe';
import { LocalesService } from './locales.service';

@Controller('admin/locales')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('superadmin')
export class LocalesController {
  constructor(private readonly localesService: LocalesService) {}

  @Get()
  listar(@Query('estado') estado?: EstadoAprobacionLocal) {
    return this.localesService.listar(estado);
  }

  @Patch(':id/aprobacion')
  resolverAprobacion(
    @Param('id') id: string,
    @Body(new ZodValidationPipe(ResolverAprobacionInput)) body: ResolverAprobacionInput,
  ) {
    return this.localesService.resolverAprobacion(id, body.estado);
  }
}
