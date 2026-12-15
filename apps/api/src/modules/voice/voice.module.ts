import { Module } from '@nestjs/common';

import { CartesiaService } from './cartesia.service';
import { GeminiTtsService } from './gemini-tts.service';
import { GeminiClient } from './gemini.client';
import { GeminiService } from './gemini.service';
import { VoiceController } from './voice.controller';
import { VoiceService } from './voice.service';

@Module({
  controllers: [VoiceController],
  providers: [GeminiService, GeminiClient, GeminiTtsService, CartesiaService, VoiceService],
  exports: [VoiceService, GeminiService],
})
export class VoiceModule {}
