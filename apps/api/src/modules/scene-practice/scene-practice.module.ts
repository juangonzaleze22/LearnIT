import { Module } from '@nestjs/common';

import { VoiceModule } from '../voice/voice.module';
import { ScenePracticeController } from './scene-practice.controller';
import { ScenePracticeService } from './scene-practice.service';

@Module({
  imports: [VoiceModule],
  controllers: [ScenePracticeController],
  providers: [ScenePracticeService],
})
export class ScenePracticeModule {}
