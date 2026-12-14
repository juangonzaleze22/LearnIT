import {
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Post,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';

import type { AuthenticatedPrincipal } from '../auth/auth.types';
import { CurrentUser } from '../auth/current-user.decorator';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import {
  AskTutorDto,
  CheckLibraryAnswerDto,
  CompleteLibraryDto,
} from './dto/library.dto';
import { LibraryAiService } from './library-ai.service';
import { LibraryService } from './library.service';

@ApiTags('library')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('library')
export class LibraryController {
  constructor(
    private readonly libraryService: LibraryService,
    private readonly libraryAiService: LibraryAiService,
  ) {}

  @Get('topics')
  @ApiOperation({ summary: 'Catálogo de temas de la biblioteca con progreso' })
  getTopics(@CurrentUser() user: AuthenticatedPrincipal) {
    return this.libraryService.listTopics(user.id);
  }

  @Get('topics/:slug')
  @ApiOperation({ summary: 'Contenido de un tema, ejemplos y cuestionario' })
  getTopic(
    @CurrentUser() user: AuthenticatedPrincipal,
    @Param('slug') slug: string,
  ) {
    return this.libraryService.getTopic(user.id, slug);
  }

  @Post('topics/:slug/favorite')
  @ApiOperation({ summary: 'Agrega o quita un tema de favoritos' })
  toggleFavorite(
    @CurrentUser() user: AuthenticatedPrincipal,
    @Param('slug') slug: string,
  ) {
    return this.libraryService.toggleFavorite(user.id, slug);
  }

  @Post('topics/:slug/check')
  @ApiOperation({ summary: 'Corrige una pregunta sin revelar la respuesta correcta' })
  checkAnswer(
    @CurrentUser() user: AuthenticatedPrincipal,
    @Param('slug') slug: string,
    @Body() dto: CheckLibraryAnswerDto,
  ) {
    return this.libraryService.checkAnswer(user.id, slug, dto);
  }

  @Post('topics/:slug/complete')
  @ApiOperation({ summary: 'Evalúa el cuestionario, guarda progreso y crea repasos' })
  completeTopic(
    @CurrentUser() user: AuthenticatedPrincipal,
    @Param('slug') slug: string,
    @Body() dto: CompleteLibraryDto,
  ) {
    return this.libraryService.completeTopic(user.id, slug, dto);
  }

  @Post('topics/:slug/ai/explain')
  @Throttle({ default: { limit: 12, ttl: 60_000 } })
  @ApiOperation({ summary: 'Pide al tutor una explicación adicional del tema' })
  askTutor(
    @CurrentUser() user: AuthenticatedPrincipal,
    @Param('slug') slug: string,
    @Body() dto: AskTutorDto,
  ) {
    return this.libraryAiService.askTutor(user.id, slug, dto.question);
  }

  @Post('topics/:slug/ai/quiz')
  @Throttle({ default: { limit: 6, ttl: 60_000 } })
  @ApiOperation({ summary: 'Genera preguntas extra de práctica con IA' })
  generateAiQuiz(
    @CurrentUser() user: AuthenticatedPrincipal,
    @Param('slug') slug: string,
  ) {
    return this.libraryAiService.generateQuiz(user.id, slug);
  }

  @Post('ai-quizzes/:quizId/check')
  @ApiOperation({ summary: 'Corrige una pregunta de la práctica extra' })
  checkAiQuizAnswer(
    @CurrentUser() user: AuthenticatedPrincipal,
    @Param('quizId', ParseUUIDPipe) quizId: string,
    @Body() dto: CheckLibraryAnswerDto,
  ) {
    return this.libraryAiService.checkQuizAnswer(user.id, quizId, dto);
  }

  @Post('ai-quizzes/:quizId/complete')
  @ApiOperation({ summary: 'Corrige la práctica extra y guarda los errores en Repaso' })
  completeAiQuiz(
    @CurrentUser() user: AuthenticatedPrincipal,
    @Param('quizId', ParseUUIDPipe) quizId: string,
    @Body() dto: CompleteLibraryDto,
  ) {
    return this.libraryAiService.completeQuiz(user.id, quizId, dto);
  }
}
