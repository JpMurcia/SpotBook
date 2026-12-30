import { Body, Controller, Get, Param, Put, Req, UseGuards } from '@nestjs/common';
import type { Request } from 'express';
import { ApiBearerAuth, ApiBody, ApiOperation, ApiParam, ApiResponse, ApiTags } from '@nestjs/swagger';
import { ActualizarServiciosInput, TipoServicio } from '@spotbook/shared-types';
import { JwtAuthGuard, type AuthUser } from '../common/guards/jwt-auth.guard';
import { Roles } from '../common/guards/roles.decorator';
import { RolesGuard } from '../common/guards/roles.guard';
import { ZodValidationPipe } from '../common/zod-validation.pipe';
import { zodSchema } from '../common/swagger-zod.util';
import { ServiciosService } from './servicios.service';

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
export class ServiciosController {
  constructor(private readonly serviciosService: ServiciosService) {}

  @Get(':id/servicios')
  @ApiOperation({ summary: 'Listar los servicios actuales de un local propio' })
  @ApiParam({ name: 'id', description: 'ID del local' })
  @ApiResponse({ status: 200, description: 'Servicios del local', schema: { type: 'array', items: zodSchema(TipoServicio) } })
  listar(@Req() req: AuthedRequest, @Param('id') id: string) {
    return this.serviciosService.listar(req.user.sub, id);
  }

  @Put(':id/servicios')
  @ApiOperation({ summary: 'Reemplazar la lista de servicios/amenidades de un local' })
  @ApiParam({ name: 'id', description: 'ID del local' })
  @ApiBody({ schema: zodSchema(ActualizarServiciosInput) })
  @ApiResponse({ status: 200, description: 'Servicios actualizados' })
  reemplazar(
    @Req() req: AuthedRequest,
    @Param('id') id: string,
    @Body(new ZodValidationPipe(ActualizarServiciosInput)) body: ActualizarServiciosInput,
  ) {
    return this.serviciosService.reemplazar(req.user.sub, id, body);
  }
}
