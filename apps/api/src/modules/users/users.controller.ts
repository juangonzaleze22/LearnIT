import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  Get,
  Header,
  HttpCode,
  HttpStatus,
  NotFoundException,
  Patch,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiNoContentResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';

import { CurrentUser } from '../auth/current-user.decorator';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import type { AuthenticatedPrincipal } from '../auth/auth.types';
import { ChangeEmailDto } from './dto/change-email.dto';
import { DeleteAccountDto } from './dto/delete-account.dto';
import { UpdateProfileDto } from './dto/update-profile.dto';
import { PublicUserDto } from './user-response.dto';
import { UsersService } from './users.service';

@ApiTags('users')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('users')
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @Get('me')
  @Header('Cache-Control', 'no-store')
  @ApiOperation({ summary: 'Obtiene el perfil del usuario autenticado' })
  @ApiOkResponse({ type: PublicUserDto })
  async getProfile(@CurrentUser() principal: AuthenticatedPrincipal): Promise<PublicUserDto> {
    const user = await this.usersService.findById(principal.id);

    if (!user) {
      throw new NotFoundException('Usuario no encontrado.');
    }

    return this.usersService.toPublicUser(user);
  }

  @Patch('me')
  @Header('Cache-Control', 'no-store')
  @ApiOperation({ summary: 'Actualiza el perfil del usuario autenticado' })
  @ApiOkResponse({ type: PublicUserDto })
  async updateProfile(
    @CurrentUser() principal: AuthenticatedPrincipal,
    @Body() dto: UpdateProfileDto,
  ): Promise<PublicUserDto> {
    const user = await this.usersService.updateProfile(principal.id, dto);
    return this.usersService.toPublicUser(user);
  }

  @Patch('me/email')
  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  @Header('Cache-Control', 'no-store')
  @ApiOperation({ summary: 'Cambia el correo del usuario autenticado' })
  @ApiOkResponse({ type: PublicUserDto })
  async changeEmail(
    @CurrentUser() principal: AuthenticatedPrincipal,
    @Body() dto: ChangeEmailDto,
  ): Promise<PublicUserDto> {
    await this.usersService.verifyPassword(principal.id, dto.currentPassword);
    const user = await this.usersService.updateEmail(principal.id, dto.email);
    return this.usersService.toPublicUser(user);
  }

  @Delete('me')
  @HttpCode(HttpStatus.NO_CONTENT)
  @Throttle({ default: { limit: 3, ttl: 60_000 } })
  @ApiOperation({ summary: 'Elimina la cuenta y todos sus datos' })
  @ApiNoContentResponse()
  async deleteAccount(
    @CurrentUser() principal: AuthenticatedPrincipal,
    @Body() dto: DeleteAccountDto,
  ): Promise<void> {
    const user = await this.usersService.findById(principal.id);

    if (!user) {
      throw new NotFoundException('Usuario no encontrado.');
    }

    if (user.passwordHash) {
      if (!dto.password) {
        throw new BadRequestException('Escribe tu contraseña.');
      }

      await this.usersService.verifyPassword(principal.id, dto.password);
    }

    await this.usersService.deleteAccount(principal.id);
  }
}
