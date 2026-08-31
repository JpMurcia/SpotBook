import { Body, Controller, Get, Param, Patch, Post, Req, UseGuards } from '@nestjs/common';
import type { Request } from 'express';
import { ActualizarLocalInput, CrearLocalInput } from '@spotbook/shared-types';
import { JwtAuthGuard, type AuthUser } from '../common/guards/jwt-auth.guard';
import { Roles } from '../common/guards/roles.decorator';
import { RolesGuard } from '../common/guards/roles.guard';
import { ZodValidationPipe } from '../common/zod-validation.pipe';
import { LocalesService } from './locales.service';

interface AuthedRequest extends Request {
  user: AuthUser;
}

@Controller('locales')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('propietario')
export class LocalesController {
  constructor(private readonly localesService: LocalesService) {}

  @Get('me')
  misLocales(@Req() req: AuthedRequest) {
    return this.localesService.misLocales(req.user.sub);
  }

  @Post()
  crear(@Req() req: AuthedRequest, @Body(new ZodValidationPipe(CrearLocalInput)) body: CrearLocalInput) {
    return this.localesService.crear(req.user.sub, body);
  }

  @Patch(':id')
  actualizar(
    @Req() req: AuthedRequest,
    @Param('id') id: string,
    @Body(new ZodValidationPipe(ActualizarLocalInput)) body: ActualizarLocalInput,
  ) {
    return this.localesService.actualizar(req.user.sub, id, body);
  }
}
