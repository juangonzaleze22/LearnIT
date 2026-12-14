import {
  BadRequestException,
  Body,
  Controller,
  Post,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { ApiBearerAuth, ApiBody, ApiConsumes, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import { memoryStorage } from 'multer';

import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { SynthesizeSpeechDto } from './dto/synthesize-speech.dto';
import { TranslateTextDto } from './dto/translate-text.dto';
import { VoiceService } from './voice.service';

const ALLOWED_AUDIO_TYPES = new Set(['audio/wav', 'audio/x-wav', 'audio/wave']);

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

  @Post('transcribe')
  @Throttle({ default: { limit: 30, ttl: 60_000 } })
  @UseInterceptors(
    FileInterceptor('audio', {
      storage: memoryStorage(),
      limits: { fileSize: 6 * 1024 * 1024 },
      fileFilter: (_request, file, callback) => {
        if (!ALLOWED_AUDIO_TYPES.has(file.mimetype)) {
          callback(new BadRequestException('El audio debe estar en formato WAV.'), false);
          return;
        }

        callback(null, true);
      },
    }),
  )
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        audio: { type: 'string', format: 'binary' },
        targetPhrase: { type: 'string' },
      },
      required: ['audio'],
    },
  })
  @ApiOperation({ summary: 'Transcribe una frase corta para evaluar pronunciación' })
  async transcribe(
    @UploadedFile() audio: Express.Multer.File | undefined,
    @Body('targetPhrase') targetPhrase?: string,
  ) {
    if (!audio) {
      throw new BadRequestException('Falta el audio de la frase.');
    }

    const transcript = await this.voiceService.transcribe(
      audio.buffer,
      audio.mimetype,
      targetPhrase,
    );

    return { transcript };
  }
}
