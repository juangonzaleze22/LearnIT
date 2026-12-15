import { Module } from '@nestjs/common';

import { VoiceModule } from '../voice/voice.module';
import { SpeakingArenaController } from './speaking-arena.controller';
import { SpeakingArenaGateway } from './speaking-arena.gateway';
import { SpeakingArenaService } from './speaking-arena.service';
import { SpeakingAudioService } from './speaking-audio.service';
import { SpeakingPromptBankService } from './speaking-prompt-bank.service';

@Module({
  imports: [VoiceModule],
  controllers: [SpeakingArenaController],
  providers: [
    SpeakingArenaService,
    SpeakingArenaGateway,
    SpeakingPromptBankService,
    SpeakingAudioService,
  ],
  exports: [SpeakingArenaService],
})
export class SpeakingArenaModule {}
