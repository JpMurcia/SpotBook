import { Body, Controller, Delete, Get, HttpCode, Param, ParseUUIDPipe, Post, Req, UseGuards } from '@nestjs/common';
import type { Request } from 'express';
import { ApiBearerAuth, ApiBody, ApiOperation, ApiParam, ApiResponse, ApiTags } from '@nestjs/swagger';
import { AgregarFotoInput, FotoLocal } from '@spotbook/shared-types';
import { JwtAuthGuard, type AuthUser } from '../common/guards/jwt-auth.guard';
import { Roles } from '../common/guards/roles.decorator';
import { RolesGuard } from '../common/guards/roles.guard';
import { ZodValidationPipe } from '../common/zod-validation.pipe';
import { zodSchema } from '../common/swagger-zod.util';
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
@ApiTags('propietario')
@ApiBearerAuth('accessToken')
@ApiResponse({ status: 401, description: 'No autenticado' })
@ApiResponse({ status: 403, description: 'Rol distinto de propietario, o local de otro propietario' })
@Controller('locales')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('propietario')
export class FotosController {
  constructor(private readonly fotosService: FotosService) {}

  @Get(':id/fotos')
  @ApiOperation({ summary: 'Listar las fotos de un local propio' })
  @ApiParam({ name: 'id', description: 'ID del local' })
  @ApiResponse({ status: 200, description: 'Fotos en orden', schema: { type: 'array', items: zodSchema(FotoLocal) } })
  listar(@Req() req: AuthedRequest, @Param('id') id: string) {
    return this.fotosService.listar(req.user.sub, id);
  }

  @Delete(':id/fotos/:fotoId')
  @HttpCode(204)
  @ApiOperation({ summary: 'Eliminar una foto de un local propio' })
  @ApiParam({ name: 'id', description: 'ID del local' })
  @ApiParam({ name: 'fotoId', description: 'ID de la foto' })
  @ApiResponse({ status: 204, description: 'Foto eliminada' })
  @ApiResponse({ status: 404, description: 'La foto no existe en este local' })
  eliminar(
    @Req() req: AuthedRequest,
    @Param('id') id: string,
    @Param('fotoId', ParseUUIDPipe) fotoId: string,
  ) {
    return this.fotosService.eliminar(req.user.sub, id, fotoId);
  }

  @Post(':id/fotos')
  @ApiOperation({ summary: 'Registrar una foto ya alojada para un local' })
  @ApiParam({ name: 'id', description: 'ID del local' })
  @ApiBody({ schema: zodSchema(AgregarFotoInput) })
  @ApiResponse({ status: 201, description: 'Foto registrada', schema: zodSchema(FotoLocal) })
  agregar(
    @Req() req: AuthedRequest,
    @Param('id') id: string,
    @Body(new ZodValidationPipe(AgregarFotoInput)) body: AgregarFotoInput,
  ) {
    return this.fotosService.agregar(req.user.sub, id, body);
  }
}
