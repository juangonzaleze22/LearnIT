import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayMinSize,
  IsArray,
  IsString,
  IsUUID,
  MaxLength,
  ValidateNested,
} from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class LessonAnswerDto {
  @ApiProperty({ format: 'uuid' })
  @IsUUID()
  activityId!: string;

  @ApiProperty({ example: 'a' })
  @IsString()
  @MaxLength(40)
  optionId!: string;
}

export class CompleteLessonDto {
  @ApiProperty({ type: [LessonAnswerDto] })
  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(20)
  @ValidateNested({ each: true })
  @Type(() => LessonAnswerDto)
  answers!: LessonAnswerDto[];
}
