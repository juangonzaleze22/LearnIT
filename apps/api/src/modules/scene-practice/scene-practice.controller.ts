import {
  BadRequestException,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Post,
  Res,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { ApiBearerAuth, ApiBody, ApiConsumes, ApiOperation, ApiTags } from '@nestjs/swagger';
import { FileInterceptor } from '@nestjs/platform-express';
import { Throttle } from '@nestjs/throttler';
import type { Response } from 'express';
import { memoryStorage } from 'multer';

import type { AuthenticatedPrincipal } from '../auth/auth.types';
import { CurrentUser } from '../auth/current-user.decorator';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { ScenePracticeService } from './scene-practice.service';

const ALLOWED_AUDIO_TYPES = new Set(['audio/wav', 'audio/x-wav', 'audio/wave']);
const MAX_AUDIO_BYTES = 2 * 1024 * 1024;

@ApiTags('scene-practice')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('practice/scene-sessions')
export class ScenePracticeController {
  constructor(private readonly scenePracticeService: ScenePracticeService) {}

  @Get(':sessionId')
  @ApiOperation({ summary: 'Recupera el estado y los turnos de una llamada' })
  getSession(
    @CurrentUser() user: AuthenticatedPrincipal,
    @Param('sessionId', ParseUUIDPipe) sessionId: string,
  ) {
    return this.scenePracticeService.getSession(user.id, sessionId);
  }

  @Post(':sessionId/turns')
  @Throttle({
    default: { limit: 8, ttl: 60_000 },
    hourly: { limit: 40, ttl: 3_600_000 },
  })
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
      },
      required: ['audio'],
    },
  })
  @ApiOperation({
    summary: 'Envía un turno de voz y recibe la respuesta del coach en streaming (NDJSON)',
  })
  async submitTurn(
    @CurrentUser() user: AuthenticatedPrincipal,
    @Param('sessionId', ParseUUIDPipe) sessionId: string,
    @UploadedFile() audio: Express.Multer.File | undefined,
    @Res() res: Response,
  ): Promise<void> {
    if (!audio) {
      throw new BadRequestException('Falta el audio del turno.');
    }

    const prepared = await this.scenePracticeService.prepareTurn(
      user.id,
      sessionId,
      audio.buffer,
      audio.mimetype,
    );

    const abort = new AbortController();
    res.on('close', () => abort.abort());

    res.status(HttpStatus.OK);
    res.setHeader('Content-Type', 'application/x-ndjson; charset=utf-8');
    res.setHeader('Cache-Control', 'no-cache, no-transform');
    res.setHeader('X-Accel-Buffering', 'no');
    res.flushHeaders();

    res.write(`${JSON.stringify({ type: 'turn', ...prepared.meta })}\n`);

    try {
      for await (const event of this.scenePracticeService.streamTurnAudio(
        prepared,
        abort.signal,
      )) {
        if (res.writableEnded || res.destroyed) {
          break;
        }

        res.write(`${JSON.stringify(event)}\n`);
      }
    } catch {
      abort.abort();
    } finally {
      if (!res.writableEnded && !res.destroyed) {
        res.end();
      }
    }
  }

  @Post(':sessionId/end')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Finaliza una llamada de práctica' })
  endSession(
    @CurrentUser() user: AuthenticatedPrincipal,
    @Param('sessionId', ParseUUIDPipe) sessionId: string,
  ) {
    return this.scenePracticeService.endSession(user.id, sessionId);
  }
}
