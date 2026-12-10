import { Body, Controller, Post, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';

import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { SynthesizeSpeechDto } from './dto/synthesize-speech.dto';
import { TranslateTextDto } from './dto/translate-text.dto';
import { VoiceService } from './voice.service';

@ApiTags('voice')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('voice')
export class VoiceController {
  constructor(private readonly voiceService: VoiceService) {}

  @Post('synthesize')
  @Throttle({ default: { limit: 60, ttl: 60_000 } })
  @ApiOperation({ summary: 'Sintetiza voz para una palabra o frase corta' })
  synthesize(@Body() dto: SynthesizeSpeechDto) {
    return this.voiceService.synthesize(dto.text);
  }

  @Post('translate')
  @Throttle({ default: { limit: 40, ttl: 60_000 } })
  @ApiOperation({ summary: 'Traduce un texto al español' })
  async translate(@Body() dto: TranslateTextDto) {
    const translationEs = await this.voiceService.translateToSpanish(dto.text);
    return { translationEs };
  }
}
