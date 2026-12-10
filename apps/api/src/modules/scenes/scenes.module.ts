import { Module } from '@nestjs/common';

import { VoiceModule } from '../voice/voice.module';
import { ScenesController } from './scenes.controller';
import { ScenesService } from './scenes.service';

@Module({
  imports: [VoiceModule],
  controllers: [ScenesController],
  providers: [ScenesService],
})
export class ScenesModule {}
