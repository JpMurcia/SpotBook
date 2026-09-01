import { Controller, Get, Req, UseGuards } from '@nestjs/common';
import type { Request } from 'express';
import { ApiBearerAuth, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { PropietarioDashboard } from '@spotbook/shared-types';
import { JwtAuthGuard, type AuthUser } from '../common/guards/jwt-auth.guard';
import { Roles } from '../common/guards/roles.decorator';
import { RolesGuard } from '../common/guards/roles.guard';
import { zodSchema } from '../common/swagger-zod.util';
import { DashboardService } from './dashboard.service';

interface AuthedRequest extends Request {
  user: AuthUser;
}

@ApiTags('propietario')
@ApiBearerAuth('accessToken')
@ApiResponse({ status: 401, description: 'No autenticado' })
@ApiResponse({ status: 403, description: 'Rol distinto de propietario' })
@Controller('propietario/dashboard')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('propietario')
export class DashboardController {
  constructor(private readonly dashboardService: DashboardService) {}

  @Get()
  @ApiOperation({ summary: 'Métricas del panel del propietario (hoy/ayer), aisladas por propietario' })
  @ApiResponse({ status: 200, description: 'Dashboard del propietario', schema: zodSchema(PropietarioDashboard) })
  obtener(@Req() req: AuthedRequest) {
    return this.dashboardService.obtener(req.user.sub);
  }
}
