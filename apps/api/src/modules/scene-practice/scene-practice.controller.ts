import {
  BadRequestException,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Post,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { ApiBearerAuth, ApiBody, ApiConsumes, ApiOperation, ApiTags } from '@nestjs/swagger';
import { FileInterceptor } from '@nestjs/platform-express';
import { memoryStorage } from 'multer';

import type { AuthenticatedPrincipal } from '../auth/auth.types';
import { CurrentUser } from '../auth/current-user.decorator';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { ScenePracticeService } from './scene-practice.service';

const ALLOWED_AUDIO_TYPES = new Set(['audio/wav', 'audio/x-wav', 'audio/wave']);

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
      },
      required: ['audio'],
    },
  })
  @ApiOperation({ summary: 'Envía un turno de voz y recibe la respuesta del coach' })
  submitTurn(
    @CurrentUser() user: AuthenticatedPrincipal,
    @Param('sessionId', ParseUUIDPipe) sessionId: string,
    @UploadedFile() audio?: Express.Multer.File,
  ) {
    if (!audio) {
      throw new BadRequestException('Falta el audio del turno.');
    }

    return this.scenePracticeService.submitTurn(
      user.id,
      sessionId,
      audio.buffer,
      audio.mimetype,
    );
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
