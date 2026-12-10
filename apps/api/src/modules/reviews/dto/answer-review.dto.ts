import { IsString, MaxLength } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class AnswerReviewDto {
  @ApiProperty({ example: 'a' })
  @IsString()
  @MaxLength(40)
  optionId!: string;
}
