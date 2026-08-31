import { Body, Controller, Param, Put, Req, UseGuards } from '@nestjs/common';
import type { Request } from 'express';
import { ActualizarServiciosInput } from '@spotbook/shared-types';
import { JwtAuthGuard, type AuthUser } from '../common/guards/jwt-auth.guard';
import { Roles } from '../common/guards/roles.decorator';
import { RolesGuard } from '../common/guards/roles.guard';
import { ZodValidationPipe } from '../common/zod-validation.pipe';
import { ServiciosService } from './servicios.service';

interface AuthedRequest extends Request {
  user: AuthUser;
}

@Controller('locales')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('propietario')
export class ServiciosController {
  constructor(private readonly serviciosService: ServiciosService) {}

  @Put(':id/servicios')
  reemplazar(
    @Req() req: AuthedRequest,
    @Param('id') id: string,
    @Body(new ZodValidationPipe(ActualizarServiciosInput)) body: ActualizarServiciosInput,
  ) {
    return this.serviciosService.reemplazar(req.user.sub, id, body);
  }
}
