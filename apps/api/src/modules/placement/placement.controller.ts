import { Body, Controller, HttpCode, HttpStatus, Param, ParseUUIDPipe, Post, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';

import type { AuthenticatedPrincipal } from '../auth/auth.types';
import { CurrentUser } from '../auth/current-user.decorator';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { AnswerPlacementDto } from './dto/answer-placement.dto';
import { PlacementService } from './placement.service';

@ApiTags('placement')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('placement/sessions')
export class PlacementController {
  constructor(private readonly placementService: PlacementService) {}

  @Post()
  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  @ApiOperation({ summary: 'Inicia un diagnóstico adaptativo de inglés' })
  start(@CurrentUser() user: AuthenticatedPrincipal) {
    return this.placementService.start(user.id);
  }

  @Post(':sessionId/answer')
  @HttpCode(HttpStatus.OK)
  @Throttle({ default: { limit: 30, ttl: 60_000 } })
  @ApiOperation({ summary: 'Responde una pregunta y recibe la siguiente' })
  answer(
    @CurrentUser() user: AuthenticatedPrincipal,
    @Param('sessionId', ParseUUIDPipe) sessionId: string,
    @Body() dto: AnswerPlacementDto,
  ) {
    return this.placementService.answer(user.id, sessionId, dto);
  }
}
