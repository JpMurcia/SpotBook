import { Controller, Get, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { Analiticas } from '@spotbook/shared-types';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { Roles } from '../common/guards/roles.decorator';
import { RolesGuard } from '../common/guards/roles.guard';
import { zodSchema } from '../common/swagger-zod.util';
import { AnaliticasService } from './analiticas.service';

@ApiTags('superadmin')
@ApiBearerAuth('accessToken')
@ApiResponse({ status: 401, description: 'No autenticado' })
@ApiResponse({ status: 403, description: 'Rol distinto de superadmin' })
@Controller('admin/analiticas')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('superadmin')
export class AnaliticasController {
  constructor(private readonly analiticasService: AnaliticasService) {}

  @Get()
  @ApiOperation({ summary: 'Métricas agregadas de la plataforma' })
  @ApiResponse({ status: 200, description: 'Analíticas', schema: zodSchema(Analiticas) })
  obtener() {
    return this.analiticasService.obtener();
  }
}
