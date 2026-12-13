import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayMinSize,
  IsArray,
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
  ValidateNested,
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

import { MatchAnswerDto } from './check-answer.dto';

export class LessonAnswerDto {
  @ApiProperty({ format: 'uuid' })
  @IsUUID()
  activityId!: string;

  @ApiPropertyOptional({ example: 'a' })
  @IsOptional()
  @IsString()
  @MaxLength(40)
  optionId?: string;

  @ApiPropertyOptional({ type: [String] })
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(20)
  @IsString({ each: true })
  @MaxLength(60, { each: true })
  words?: string[];

  @ApiPropertyOptional({ type: [MatchAnswerDto] })
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(20)
  @ValidateNested({ each: true })
  @Type(() => MatchAnswerDto)
  matches?: MatchAnswerDto[];
}

export class CompleteLessonDto {
  @ApiProperty({ type: [LessonAnswerDto] })
  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(40)
  @ValidateNested({ each: true })
  @Type(() => LessonAnswerDto)
  answers!: LessonAnswerDto[];

  @ApiPropertyOptional({ type: [LessonAnswerDto] })
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(40)
  @ValidateNested({ each: true })
  @Type(() => LessonAnswerDto)
  firstAnswers?: LessonAnswerDto[];
}
