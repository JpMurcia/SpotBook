import { Body, Controller, Param, Patch, Post, Req, UseGuards } from '@nestjs/common';
import type { Request } from 'express';
import { ActualizarCanchaInput, CrearCanchaInput } from '@spotbook/shared-types';
import { JwtAuthGuard, type AuthUser } from '../common/guards/jwt-auth.guard';
import { Roles } from '../common/guards/roles.decorator';
import { RolesGuard } from '../common/guards/roles.guard';
import { ZodValidationPipe } from '../common/zod-validation.pipe';
import { CanchasService } from './canchas.service';

interface AuthedRequest extends Request {
  user: AuthUser;
}

@Controller()
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('propietario')
export class CanchasController {
  constructor(private readonly canchasService: CanchasService) {}

  @Post('locales/:id/canchas')
  crear(
    @Req() req: AuthedRequest,
    @Param('id') localId: string,
    @Body(new ZodValidationPipe(CrearCanchaInput)) body: CrearCanchaInput,
  ) {
    return this.canchasService.crear(req.user.sub, localId, body);
  }

  @Patch('canchas/:id')
  actualizarTarifas(
    @Req() req: AuthedRequest,
    @Param('id') canchaId: string,
    @Body(new ZodValidationPipe(ActualizarCanchaInput)) body: ActualizarCanchaInput,
  ) {
    return this.canchasService.actualizarTarifas(req.user.sub, canchaId, body);
  }
}
