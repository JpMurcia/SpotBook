import { Controller, Get, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { Roles } from '../common/guards/roles.decorator';
import { RolesGuard } from '../common/guards/roles.guard';
import { AnaliticasService } from './analiticas.service';

@Controller('admin/analiticas')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('superadmin')
export class AnaliticasController {
  constructor(private readonly analiticasService: AnaliticasService) {}

  @Get()
  obtener() {
    return this.analiticasService.obtener();
  }
}
