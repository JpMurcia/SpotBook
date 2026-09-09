import { Body, Controller, Get, Param, Patch, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiBody, ApiOperation, ApiParam, ApiQuery, ApiResponse, ApiTags } from '@nestjs/swagger';
import { Local, ResolverAprobacionInput } from '@spotbook/shared-types';
import type { EstadoAprobacionLocal } from '@spotbook/shared-types';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { Roles } from '../common/guards/roles.decorator';
import { RolesGuard } from '../common/guards/roles.guard';
import { ZodValidationPipe } from '../common/zod-validation.pipe';
import { zodSchema } from '../common/swagger-zod.util';
import { LocalesService } from './locales.service';

@ApiTags('superadmin')
@ApiBearerAuth('accessToken')
@ApiResponse({ status: 401, description: 'No autenticado' })
@ApiResponse({ status: 403, description: 'Rol distinto de superadmin' })
@Controller('admin/locales')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('superadmin')
export class LocalesController {
  constructor(private readonly localesService: LocalesService) {}

  @Get()
  @ApiOperation({
    summary:
      'Listar locales de cualquier propietario, opcionalmente filtrados por estado de aprobación y/o propietario (sin filtro, trae todos)',
  })
  @ApiQuery({ name: 'estado', required: false, enum: ['pendiente', 'aprobado', 'rechazado'] })
  @ApiQuery({ name: 'propietarioId', required: false })
  @ApiResponse({ status: 200, description: 'Locales', schema: { type: 'array', items: zodSchema(Local) } })
  listar(@Query('estado') estado?: EstadoAprobacionLocal, @Query('propietarioId') propietarioId?: string) {
    return this.localesService.listar(estado, propietarioId);
  }

  @Get(':id/canchas')
  @ApiOperation({ summary: 'Listar las canchas de cualquier local (sin restricción de dueño)' })
  @ApiParam({ name: 'id', description: 'ID del local' })
  canchasDeLocal(@Param('id') id: string) {
    return this.localesService.canchasDeLocal(id);
  }

  @Patch(':id/aprobacion')
  @ApiOperation({ summary: 'Aprobar o rechazar un local pendiente' })
  @ApiParam({ name: 'id', description: 'ID del local' })
  @ApiBody({ schema: zodSchema(ResolverAprobacionInput) })
  @ApiResponse({ status: 200, description: 'Local actualizado', schema: zodSchema(Local) })
  @ApiResponse({ status: 409, description: 'El local ya estaba en ese estado' })
  resolverAprobacion(
    @Param('id') id: string,
    @Body(new ZodValidationPipe(ResolverAprobacionInput)) body: ResolverAprobacionInput,
  ) {
    return this.localesService.resolverAprobacion(id, body.estado);
  }
}
