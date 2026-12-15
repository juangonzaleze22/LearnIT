import {
  Body,
  Controller,
  Get,
  Param,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';

import type { AuthenticatedPrincipal } from '../auth/auth.types';
import { CurrentUser } from '../auth/current-user.decorator';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { CreateSpeakingRoomDto } from './dto/create-speaking-room.dto';
import { SpeakingArenaService } from './speaking-arena.service';

@ApiTags('arena-speaking')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('arena/speaking')
export class SpeakingArenaController {
  constructor(private readonly speakingArenaService: SpeakingArenaService) {}

  @Post('rooms')
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  @ApiOperation({ summary: 'Crea una sala de Arena Speaking' })
  async createRoom(
    @CurrentUser() user: AuthenticatedPrincipal,
    @Body() dto: CreateSpeakingRoomDto,
  ) {
    const room = await this.speakingArenaService.createRoom(user.id, dto);
    return { ...room, sharePath: `/app/arena/room/${room.code}` };
  }

  @Get('rooms')
  @ApiOperation({ summary: 'Lista las salas abiertas de Arena Speaking' })
  listRooms() {
    return this.speakingArenaService.listOpenRooms();
  }

  @Get('rooms/:code')
  @ApiOperation({ summary: 'Consulta una sala de Arena Speaking por su código' })
  getRoom(@Param('code') code: string) {
    return this.speakingArenaService.preview(code);
  }

  @Get('leaderboard')
  @ApiOperation({ summary: 'Ranking de la liga de speaking (global o semanal)' })
  leaderboard(
    @CurrentUser() user: AuthenticatedPrincipal,
    @Query('scope') scope?: string,
  ) {
    return this.speakingArenaService.leaderboard(
      scope === 'week' ? 'week' : 'all',
      user.id,
    );
  }

  @Get('history')
  @ApiOperation({ summary: 'Tus últimas partidas de Arena Speaking' })
  history(@CurrentUser() user: AuthenticatedPrincipal) {
    return this.speakingArenaService.history(user.id);
  }
}
