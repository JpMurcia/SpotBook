import { Controller, Get, Query, Req, UseGuards } from '@nestjs/common';
import type { Request } from 'express';
import { ApiBearerAuth, ApiOperation, ApiQuery, ApiResponse, ApiTags } from '@nestjs/swagger';
import { ReservaConContacto } from '@spotbook/shared-types';
import { JwtAuthGuard, type AuthUser } from '../common/guards/jwt-auth.guard';
import { Roles } from '../common/guards/roles.decorator';
import { RolesGuard } from '../common/guards/roles.guard';
import { zodSchema } from '../common/swagger-zod.util';
import { ReservasService } from './reservas.service';

interface AuthedRequest extends Request {
  user: AuthUser;
}

@ApiTags('propietario')
@ApiBearerAuth('accessToken')
@ApiResponse({ status: 401, description: 'No autenticado' })
@ApiResponse({ status: 403, description: 'Rol distinto de propietario, o local ajeno' })
@Controller('propietario/reservas')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('propietario')
export class ReservasController {
  constructor(private readonly reservasService: ReservasService) {}

  @Get()
  @ApiOperation({
    summary:
      'Listar reservas de los locales propios, con el contacto del jugador que la hizo (008, US6)',
  })
  @ApiQuery({ name: 'localId', required: false, description: 'Filtrar por un local propio' })
  @ApiResponse({
    status: 200,
    description: 'Reservas con contacto del jugador',
    schema: { type: 'array', items: zodSchema(ReservaConContacto) },
  })
  listar(@Req() req: AuthedRequest, @Query('localId') localId?: string) {
    return this.reservasService.listarConContacto(req.user.sub, localId);
  }
}
