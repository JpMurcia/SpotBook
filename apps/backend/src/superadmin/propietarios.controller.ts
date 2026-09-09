import { Controller, Get, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { PropietarioConResumen } from '@spotbook/shared-types';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { Roles } from '../common/guards/roles.decorator';
import { RolesGuard } from '../common/guards/roles.guard';
import { zodSchema } from '../common/swagger-zod.util';
import { PropietariosService } from './propietarios.service';

@ApiTags('superadmin')
@ApiBearerAuth('accessToken')
@ApiResponse({ status: 401, description: 'No autenticado' })
@ApiResponse({ status: 403, description: 'Rol distinto de superadmin' })
@Controller('admin/propietarios')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('superadmin')
export class PropietariosController {
  constructor(private readonly propietariosService: PropietariosService) {}

  @Get()
  @ApiOperation({ summary: 'Listar todos los propietarios con sus conteos de locales/canchas/reservas' })
  @ApiResponse({
    status: 200,
    description: 'Propietarios',
    schema: { type: 'array', items: zodSchema(PropietarioConResumen) },
  })
  listar() {
    return this.propietariosService.listar();
  }
}
