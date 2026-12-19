import { Controller, Get, Param, ParseUUIDPipe, Post, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';

import type { AuthenticatedPrincipal } from '../auth/auth.types';
import { CurrentUser } from '../auth/current-user.decorator';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { ScenesService } from './scenes.service';

@ApiTags('scenes')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('scenes')
export class ScenesController {
  constructor(private readonly scenesService: ScenesService) {}

  @Get()
  @ApiOperation({ summary: 'Escenarios de conversación publicados' })
  list() {
    return this.scenesService.list();
  }

  @Get(':sceneId')
  @ApiOperation({ summary: 'Detalle, situación y expresiones de un escenario' })
  getById(@Param('sceneId', ParseUUIDPipe) sceneId: string) {
    return this.scenesService.getById(sceneId);
  }

  @Post(':sceneId/sessions')
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  @ApiOperation({ summary: 'Inicia una llamada de práctica contextual' })
  startSession(
    @CurrentUser() user: AuthenticatedPrincipal,
    @Param('sceneId', ParseUUIDPipe) sceneId: string,
  ) {
    return this.scenesService.startSession(user.id, sceneId);
  }
}
