import { Module } from '@nestjs/common';

import { ProgressModule } from '../progress/progress.module';
import { CurriculumController } from './curriculum.controller';
import { CurriculumPersistence } from './curriculum.persistence';
import { CurriculumService } from './curriculum.service';

@Module({
  imports: [ProgressModule],
  controllers: [CurriculumController],
  providers: [CurriculumService, CurriculumPersistence],
  exports: [CurriculumService],
})
export class CurriculumModule {}
