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
import { ArenaService } from './arena.service';
import { CreateArenaRoomDto } from './dto/create-arena-room.dto';

@ApiTags('arena')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('arena')
export class ArenaController {
  constructor(private readonly arenaService: ArenaService) {}

  @Post('rooms')
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  @ApiOperation({ summary: 'Crea una sala de la arena' })
  async createRoom(
    @CurrentUser() user: AuthenticatedPrincipal,
    @Body() dto: CreateArenaRoomDto,
  ) {
    const room = await this.arenaService.createRoom(user.id, dto);
    return { ...room, sharePath: `/app/arena/room/${room.code}` };
  }

  @Get('rooms')
  @ApiOperation({ summary: 'Lista las salas abiertas' })
  listRooms() {
    return this.arenaService.listOpenRooms();
  }

  @Get('rooms/:code')
  @ApiOperation({ summary: 'Consulta una sala por su código' })
  getRoom(@Param('code') code: string) {
    return this.arenaService.preview(code);
  }

  @Get('leaderboard')
  @ApiOperation({ summary: 'Ranking de la liga (global o semanal)' })
  leaderboard(
    @CurrentUser() user: AuthenticatedPrincipal,
    @Query('scope') scope?: string,
  ) {
    return this.arenaService.leaderboard(scope === 'week' ? 'week' : 'all', user.id);
  }

  @Get('history')
  @ApiOperation({ summary: 'Tus últimas partidas de la arena' })
  history(@CurrentUser() user: AuthenticatedPrincipal) {
    return this.arenaService.history(user.id);
  }
}
