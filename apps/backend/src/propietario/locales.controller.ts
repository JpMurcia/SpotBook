import { Body, Controller, Get, Param, Patch, Post, Req, UseGuards } from '@nestjs/common';
import type { Request } from 'express';
import { ApiBearerAuth, ApiBody, ApiOperation, ApiParam, ApiResponse, ApiTags } from '@nestjs/swagger';
import { ActualizarLocalInput, CrearLocalInput, Local, MetricasEnlace } from '@spotbook/shared-types';
import { JwtAuthGuard, type AuthUser } from '../common/guards/jwt-auth.guard';
import { Roles } from '../common/guards/roles.decorator';
import { RolesGuard } from '../common/guards/roles.guard';
import { ZodValidationPipe } from '../common/zod-validation.pipe';
import { zodSchema } from '../common/swagger-zod.util';
import { LocalesService } from './locales.service';

interface AuthedRequest extends Request {
  user: AuthUser;
}

@ApiTags('propietario')
@ApiBearerAuth('accessToken')
@ApiResponse({ status: 401, description: 'No autenticado' })
@ApiResponse({ status: 403, description: 'Rol distinto de propietario, o local de otro propietario' })
@Controller('locales')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('propietario')
export class LocalesController {
  constructor(private readonly localesService: LocalesService) {}

  @Get('me')
  @ApiOperation({ summary: 'Listar mis locales' })
  @ApiResponse({ status: 200, description: 'Locales del propietario autenticado', schema: { type: 'array', items: zodSchema(Local) } })
  misLocales(@Req() req: AuthedRequest) {
    return this.localesService.misLocales(req.user.sub);
  }

  @Post()
  @ApiOperation({ summary: 'Crear un local (queda en estado pendiente de aprobación)' })
  @ApiBody({ schema: zodSchema(CrearLocalInput) })
  @ApiResponse({ status: 201, description: 'Local creado', schema: zodSchema(Local) })
  crear(@Req() req: AuthedRequest, @Body(new ZodValidationPipe(CrearLocalInput)) body: CrearLocalInput) {
    return this.localesService.crear(req.user.sub, body);
  }

  @Get(':id/metricas-enlace')
  @ApiOperation({ summary: 'Visitas y reservas atribuidas al enlace público de un local propio (últimos 30 días)' })
  @ApiParam({ name: 'id', description: 'ID del local' })
  @ApiResponse({ status: 200, description: 'Métricas del enlace', schema: zodSchema(MetricasEnlace) })
  metricasEnlace(@Req() req: AuthedRequest, @Param('id') id: string) {
    return this.localesService.obtenerMetricasEnlace(req.user.sub, id);
  }

  @Patch(':id')
  @ApiOperation({
    summary:
      'Actualizar datos de un local propio (nombre, dirección, ubicación y contacto: ciudad, WhatsApp directo, correo, Instagram, Facebook)',
  })
  @ApiParam({ name: 'id', description: 'ID del local' })
  @ApiBody({ schema: zodSchema(ActualizarLocalInput) })
  @ApiResponse({ status: 200, description: 'Local actualizado', schema: zodSchema(Local) })
  actualizar(
    @Req() req: AuthedRequest,
    @Param('id') id: string,
    @Body(new ZodValidationPipe(ActualizarLocalInput)) body: ActualizarLocalInput,
  ) {
    return this.localesService.actualizar(req.user.sub, id, body);
  }
}
