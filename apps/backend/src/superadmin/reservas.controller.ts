import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiQuery, ApiResponse, ApiTags } from '@nestjs/swagger';
import { ReservaConPropietario } from '@spotbook/shared-types';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { Roles } from '../common/guards/roles.decorator';
import { RolesGuard } from '../common/guards/roles.guard';
import { zodSchema } from '../common/swagger-zod.util';
import { ReservasService } from './reservas.service';

@ApiTags('superadmin')
@ApiBearerAuth('accessToken')
@ApiResponse({ status: 401, description: 'No autenticado' })
@ApiResponse({ status: 403, description: 'Rol distinto de superadmin' })
@Controller('admin/reservas')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('superadmin')
export class ReservasController {
  constructor(private readonly reservasService: ReservasService) {}

  @Get()
  @ApiOperation({ summary: 'Listar reservas de todos los propietarios, opcionalmente filtradas por uno' })
  @ApiQuery({ name: 'propietarioId', required: false })
  @ApiResponse({
    status: 200,
    description: 'Reservas con contacto y propietario',
    schema: { type: 'array', items: zodSchema(ReservaConPropietario) },
  })
  listar(@Query('propietarioId') propietarioId?: string) {
    return this.reservasService.listar(propietarioId);
  }
}
