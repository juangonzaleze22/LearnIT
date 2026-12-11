import { Body, Controller, Get, Param, ParseUUIDPipe, Post, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';

import type { AuthenticatedPrincipal } from '../auth/auth.types';
import { CurrentUser } from '../auth/current-user.decorator';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { CurriculumService } from './curriculum.service';
import { CheckAnswerDto } from './dto/check-answer.dto';
import { CompleteLessonDto } from './dto/complete-lesson.dto';

@ApiTags('curriculum')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('curriculum')
export class CurriculumController {
  constructor(private readonly curriculumService: CurriculumService) {}

  @Get('summary')
  @ApiOperation({ summary: 'Resumen de nivel, progreso y repasos pendientes' })
  getSummary(@CurrentUser() user: AuthenticatedPrincipal) {
    return this.curriculumService.getSummary(user.id);
  }

  @Get('path')
  @ApiOperation({ summary: 'Ruta completa con secciones, unidades y lecciones' })
  getPath(@CurrentUser() user: AuthenticatedPrincipal) {
    return this.curriculumService.getPath(user.id);
  }

  @Get('lessons/:lessonId')
  @ApiOperation({ summary: 'Contenido de una lección desbloqueada' })
  getLesson(
    @CurrentUser() user: AuthenticatedPrincipal,
    @Param('lessonId', ParseUUIDPipe) lessonId: string,
  ) {
    return this.curriculumService.getLesson(user.id, lessonId);
  }

  @Post('lessons/:lessonId/check')
  @ApiOperation({ summary: 'Corrige una actividad sin revelar la respuesta correcta' })
  checkAnswer(
    @CurrentUser() user: AuthenticatedPrincipal,
    @Param('lessonId', ParseUUIDPipe) lessonId: string,
    @Body() dto: CheckAnswerDto,
  ) {
    return this.curriculumService.checkAnswer(user.id, lessonId, dto);
  }

  @Post('lessons/:lessonId/complete')
  @ApiOperation({ summary: 'Evalúa una lección, guarda progreso y crea repasos' })
  completeLesson(
    @CurrentUser() user: AuthenticatedPrincipal,
    @Param('lessonId', ParseUUIDPipe) lessonId: string,
    @Body() dto: CompleteLessonDto,
  ) {
    return this.curriculumService.completeLesson(user.id, lessonId, dto);
  }
}
