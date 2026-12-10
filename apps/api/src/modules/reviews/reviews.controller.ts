import { Body, Controller, Get, Param, ParseUUIDPipe, Post, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';

import type { AuthenticatedPrincipal } from '../auth/auth.types';
import { CurrentUser } from '../auth/current-user.decorator';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { AnswerReviewDto } from './dto/answer-review.dto';
import { ReviewsService } from './reviews.service';

@ApiTags('reviews')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('reviews')
export class ReviewsController {
  constructor(private readonly reviewsService: ReviewsService) {}

  @Get('summary')
  @ApiOperation({ summary: 'Número de repasos pendientes' })
  getSummary(@CurrentUser() user: AuthenticatedPrincipal) {
    return this.reviewsService.getSummary(user.id);
  }

  @Get('due')
  @ApiOperation({ summary: 'Tarjetas de repaso pendientes' })
  getDue(@CurrentUser() user: AuthenticatedPrincipal) {
    return this.reviewsService.getDue(user.id);
  }

  @Post(':cardId/answer')
  @ApiOperation({ summary: 'Responde una tarjeta y programa el siguiente repaso' })
  answer(
    @CurrentUser() user: AuthenticatedPrincipal,
    @Param('cardId', ParseUUIDPipe) cardId: string,
    @Body() dto: AnswerReviewDto,
  ) {
    return this.reviewsService.answer(user.id, cardId, dto);
  }
}
