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

import { validateWavBuffer } from '../../common/audio/wav';
import type { AuthenticatedPrincipal } from '../auth/auth.types';
import { CurrentUser } from '../auth/current-user.decorator';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { SynthesizeSpeechDto } from './dto/synthesize-speech.dto';
import { TranscribeAudioDto } from './dto/transcribe-audio.dto';
import { TranslateTextDto } from './dto/translate-text.dto';
import { VoiceService } from './voice.service';

const ALLOWED_AUDIO_TYPES = new Set(['audio/wav', 'audio/x-wav', 'audio/wave']);
const MAX_AUDIO_BYTES = 2 * 1024 * 1024;
const MAX_AUDIO_SECONDS = 30;

@ApiTags('voice')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('voice')
export class VoiceController {
  constructor(private readonly voiceService: VoiceService) {}

  @Post('synthesize')
  @Throttle({ default: { limit: 30, ttl: 60_000 } })
  @ApiOperation({ summary: 'Sintetiza voz para una palabra o frase corta' })
  synthesize(
    @CurrentUser() user: AuthenticatedPrincipal,
    @Body() dto: SynthesizeSpeechDto,
  ) {
    return this.voiceService.synthesize(dto.text, 'en', user.id);
  }

  @Post('translate')
  @Throttle({ default: { limit: 20, ttl: 60_000 } })
  @ApiOperation({ summary: 'Traduce un texto al español' })
  async translate(
    @CurrentUser() user: AuthenticatedPrincipal,
    @Body() dto: TranslateTextDto,
  ) {
    const translationEs = await this.voiceService.translateToSpanish(dto.text, user.id);
    return { translationEs };
  }

  @Post('transcribe')
  @Throttle({ default: { limit: 15, ttl: 60_000 } })
  @UseInterceptors(
    FileInterceptor('audio', {
      storage: memoryStorage(),
      limits: {
        fileSize: MAX_AUDIO_BYTES,
        files: 1,
        fields: 5,
        fieldSize: 2048,
      },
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
    @CurrentUser() user: AuthenticatedPrincipal,
    @UploadedFile() audio: Express.Multer.File | undefined,
    @Body() dto: TranscribeAudioDto,
  ) {
    if (!audio) {
      throw new BadRequestException('Falta el audio de la frase.');
    }

    const validation = validateWavBuffer(audio.buffer, {
      maxBytes: MAX_AUDIO_BYTES,
      maxDurationSeconds: MAX_AUDIO_SECONDS,
    });

    if (!validation.ok) {
      throw new BadRequestException(
        validation.reason === 'too_large'
          ? 'El audio supera el tamaño permitido.'
          : validation.reason === 'too_long'
            ? 'El audio es demasiado largo.'
            : 'El audio debe ser un WAV válido de 16 bits mono.',
      );
    }

    const transcript = await this.voiceService.transcribe(
      audio.buffer,
      audio.mimetype,
      dto.targetPhrase,
      user.id,
    );

    return { transcript };
  }
}
