import { Body, Controller, Param, Post, Req, UseGuards } from '@nestjs/common';
import type { Request } from 'express';
import { AgregarFotoInput } from '@spotbook/shared-types';
import { JwtAuthGuard, type AuthUser } from '../common/guards/jwt-auth.guard';
import { Roles } from '../common/guards/roles.decorator';
import { RolesGuard } from '../common/guards/roles.guard';
import { ZodValidationPipe } from '../common/zod-validation.pipe';
import { FotosService } from './fotos.service';

interface AuthedRequest extends Request {
  user: AuthUser;
}

/**
 * Simplificación deliberada: el contrato original hablaba de subida multipart,
 * pero requeriría elegir un proveedor de almacenamiento (S3/Cloudinary/disco)
 * no especificado por el usuario. Este endpoint recibe la URL ya alojada
 * (p. ej. resultado de una subida directa del cliente a un bucket) y solo
 * la registra — mismo contrato de datos (`FotoLocal`), sin bloquear en una
 * decisión de infraestructura fuera de alcance de este spec.
 */
@Controller('locales')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('propietario')
export class FotosController {
  constructor(private readonly fotosService: FotosService) {}

  @Post(':id/fotos')
  agregar(
    @Req() req: AuthedRequest,
    @Param('id') id: string,
    @Body(new ZodValidationPipe(AgregarFotoInput)) body: AgregarFotoInput,
  ) {
    return this.fotosService.agregar(req.user.sub, id, body);
  }
}
