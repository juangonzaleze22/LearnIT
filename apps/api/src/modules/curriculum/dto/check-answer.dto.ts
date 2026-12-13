import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  IsArray,
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
  ValidateNested,
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class MatchAnswerDto {
  @ApiProperty({ example: 'p1' })
  @IsString()
  @MaxLength(80)
  leftId!: string;

  @ApiProperty({ example: 'r1' })
  @IsString()
  @MaxLength(80)
  rightId!: string;
}

export class CheckAnswerDto {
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
