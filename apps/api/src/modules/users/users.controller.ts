import { Body, Controller, Get, Header, NotFoundException, Patch, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

import { CurrentUser } from '../auth/current-user.decorator';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import type { AuthenticatedPrincipal } from '../auth/auth.types';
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
}
