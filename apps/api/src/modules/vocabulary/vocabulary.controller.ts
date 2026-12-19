import { Body, Controller, Get, Post, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';

import type { AuthenticatedPrincipal } from '../auth/auth.types';
import { CurrentUser } from '../auth/current-user.decorator';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { LookupWordDto } from './dto/lookup-word.dto';
import { SaveWordDto } from './dto/save-word.dto';
import { VocabularyService } from './vocabulary.service';

@ApiTags('vocabulary')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('vocabulary')
export class VocabularyController {
  constructor(private readonly vocabularyService: VocabularyService) {}

  @Post('lookup')
  @Throttle({ default: { limit: 20, ttl: 60_000 } })
  @ApiOperation({ summary: 'Traduce y explica una palabra en contexto' })
  lookup(@CurrentUser() user: AuthenticatedPrincipal, @Body() dto: LookupWordDto) {
    return this.vocabularyService.lookup(user.id, dto);
  }

  @Get('saved')
  @ApiOperation({ summary: 'Palabras guardadas por el usuario' })
  list(@CurrentUser() user: AuthenticatedPrincipal) {
    return this.vocabularyService.list(user.id);
  }

  @Post('saved')
  @Throttle({ default: { limit: 30, ttl: 60_000 } })
  @ApiOperation({ summary: 'Guarda una palabra para estudiarla después' })
  save(@CurrentUser() user: AuthenticatedPrincipal, @Body() dto: SaveWordDto) {
    return this.vocabularyService.save(user.id, dto);
  }
}
