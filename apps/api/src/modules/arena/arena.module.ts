import { Module } from '@nestjs/common';

import { SpeakingArenaModule } from '../speaking-arena/speaking-arena.module';
import { VoiceModule } from '../voice/voice.module';
import { ArenaAudioService } from './arena-audio.service';
import { ArenaController } from './arena.controller';
import { ArenaEvents } from './arena.events';
import { ArenaGateway } from './arena.gateway';
import { ArenaPersistence } from './arena.persistence';
import { ArenaRoundController } from './arena.round-controller';
import { ArenaService } from './arena.service';
import { ArenaStore } from './arena.store';
import { QuestionBankService } from './question-bank.service';

@Module({
  imports: [VoiceModule, SpeakingArenaModule],
  controllers: [ArenaController],
  providers: [
    ArenaService,
    ArenaGateway,
    ArenaStore,
    ArenaPersistence,
    ArenaEvents,
    ArenaAudioService,
    ArenaRoundController,
    QuestionBankService,
  ],
  exports: [ArenaService],
})
export class ArenaModule {}
