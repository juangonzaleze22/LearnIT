import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayMinSize,
  IsArray,
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
  MinLength,
  ValidateNested,
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class LibraryMatchAnswerDto {
  @ApiProperty({ example: 'p1' })
  @IsString()
  @MaxLength(80)
  leftId!: string;

  @ApiProperty({ example: 'p1' })
  @IsString()
  @MaxLength(80)
  rightId!: string;
}

export class LibraryAnswerDto {
  @ApiProperty({ format: 'uuid' })
  @IsUUID()
  questionId!: string;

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

  @ApiPropertyOptional({ type: [LibraryMatchAnswerDto] })
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(20)
  @ValidateNested({ each: true })
  @Type(() => LibraryMatchAnswerDto)
  matches?: LibraryMatchAnswerDto[];
}

export class CheckLibraryAnswerDto {
  @ApiProperty({ format: 'uuid' })
  @IsUUID()
  questionId!: string;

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

  @ApiPropertyOptional({ type: [LibraryMatchAnswerDto] })
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(20)
  @ValidateNested({ each: true })
  @Type(() => LibraryMatchAnswerDto)
  matches?: LibraryMatchAnswerDto[];
}

export class CompleteLibraryDto {
  @ApiProperty({ type: [LibraryAnswerDto] })
  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(40)
  @ValidateNested({ each: true })
  @Type(() => LibraryAnswerDto)
  answers!: LibraryAnswerDto[];

  @ApiPropertyOptional({ type: [LibraryAnswerDto] })
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(40)
  @ValidateNested({ each: true })
  @Type(() => LibraryAnswerDto)
  firstAnswers?: LibraryAnswerDto[];
}

export class AskTutorDto {
  @ApiProperty({ example: '¿Cuándo uso did y cuándo uso was?' })
  @IsString()
  @MinLength(3)
  @MaxLength(500)
  question!: string;
}
