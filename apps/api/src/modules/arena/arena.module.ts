import { Module } from '@nestjs/common';

import { VoiceModule } from '../voice/voice.module';
import { ArenaController } from './arena.controller';
import { ArenaGateway } from './arena.gateway';
import { ArenaService } from './arena.service';
import { QuestionBankService } from './question-bank.service';

@Module({
  imports: [VoiceModule],
  controllers: [ArenaController],
  providers: [ArenaService, ArenaGateway, QuestionBankService],
  exports: [ArenaService],
})
export class ArenaModule {}
