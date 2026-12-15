import { Module } from '@nestjs/common';

import { VoiceModule } from '../voice/voice.module';
import { SpeakingArenaController } from './speaking-arena.controller';
import { SpeakingArenaEvents } from './speaking-arena.events';
import { SpeakingArenaGateway } from './speaking-arena.gateway';
import { SpeakingArenaPersistence } from './speaking-arena.persistence';
import { SpeakingArenaRoundController } from './speaking-arena.round-controller';
import { SpeakingArenaService } from './speaking-arena.service';
import { SpeakingArenaStore } from './speaking-arena.store';
import { SpeakingAudioService } from './speaking-audio.service';
import { SpeakingPromptBankService } from './speaking-prompt-bank.service';

@Module({
  imports: [VoiceModule],
  controllers: [SpeakingArenaController],
  providers: [
    SpeakingArenaService,
    SpeakingArenaGateway,
    SpeakingArenaStore,
    SpeakingArenaPersistence,
    SpeakingArenaEvents,
    SpeakingArenaRoundController,
    SpeakingPromptBankService,
    SpeakingAudioService,
  ],
  exports: [SpeakingArenaService],
})
export class SpeakingArenaModule {}
