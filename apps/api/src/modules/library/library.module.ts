import { Module } from '@nestjs/common';

import { ProgressModule } from '../progress/progress.module';
import { VoiceModule } from '../voice/voice.module';
import { LibraryAiService } from './library-ai.service';
import { LibraryController } from './library.controller';
import { LibraryService } from './library.service';

@Module({
  imports: [ProgressModule, VoiceModule],
  controllers: [LibraryController],
  providers: [LibraryService, LibraryAiService],
  exports: [LibraryService],
})
export class LibraryModule {}
