import { Body, Controller, Get, Param, Patch, Post, Req, UseGuards } from '@nestjs/common';
import type { Request } from 'express';
import { ApiBearerAuth, ApiBody, ApiOperation, ApiParam, ApiResponse, ApiTags } from '@nestjs/swagger';
import { ActualizarCanchaInput, CanchaConNombre, CrearCanchaInput } from '@spotbook/shared-types';
import { JwtAuthGuard, type AuthUser } from '../common/guards/jwt-auth.guard';
import { Roles } from '../common/guards/roles.decorator';
import { RolesGuard } from '../common/guards/roles.guard';
import { ZodValidationPipe } from '../common/zod-validation.pipe';
import { zodSchema } from '../common/swagger-zod.util';
import { CanchasService } from './canchas.service';

interface AuthedRequest extends Request {
  user: AuthUser;
}

@ApiTags('propietario')
@ApiBearerAuth('accessToken')
@ApiResponse({ status: 401, description: 'No autenticado' })
@ApiResponse({ status: 403, description: 'Rol distinto de propietario, o local/cancha de otro propietario' })
@Controller()
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('propietario')
export class CanchasController {
  constructor(private readonly canchasService: CanchasService) {}

  @Get('locales/:id/canchas')
  @ApiOperation({ summary: 'Listar las canchas de un local propio' })
  @ApiParam({ name: 'id', description: 'ID del local' })
  @ApiResponse({ status: 200, description: 'Canchas del local', schema: { type: 'array', items: zodSchema(CanchaConNombre) } })
  listarPorLocal(@Req() req: AuthedRequest, @Param('id') localId: string) {
    return this.canchasService.listarPorLocal(req.user.sub, localId);
  }

  @Post('locales/:id/canchas')
  @ApiOperation({ summary: 'Crear una cancha dentro de un local propio' })
  @ApiParam({ name: 'id', description: 'ID del local' })
  @ApiBody({ schema: zodSchema(CrearCanchaInput) })
  @ApiResponse({ status: 201, description: 'Cancha creada', schema: zodSchema(CanchaConNombre) })
  crear(
    @Req() req: AuthedRequest,
    @Param('id') localId: string,
    @Body(new ZodValidationPipe(CrearCanchaInput)) body: CrearCanchaInput,
  ) {
    return this.canchasService.crear(req.user.sub, localId, body);
  }

  @Patch('canchas/:id')
  @ApiOperation({ summary: 'Actualizar tarifas y datos de una cancha propia' })
  @ApiParam({ name: 'id', description: 'ID de la cancha' })
  @ApiBody({ schema: zodSchema(ActualizarCanchaInput) })
  @ApiResponse({ status: 200, description: 'Cancha actualizada', schema: zodSchema(CanchaConNombre) })
  actualizar(
    @Req() req: AuthedRequest,
    @Param('id') canchaId: string,
    @Body(new ZodValidationPipe(ActualizarCanchaInput)) body: ActualizarCanchaInput,
  ) {
    return this.canchasService.actualizar(req.user.sub, canchaId, body);
  }
}
