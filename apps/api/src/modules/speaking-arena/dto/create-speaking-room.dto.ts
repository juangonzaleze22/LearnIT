import { CefrLevel } from '@prisma/client';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsBoolean,
  IsEnum,
  IsInt,
  IsOptional,
  Max,
  Min,
} from 'class-validator';

export class CreateSpeakingRoomDto {
  @ApiProperty({ enum: CefrLevel, example: CefrLevel.A2 })
  @IsEnum(CefrLevel)
  level!: CefrLevel;

  @ApiPropertyOptional({ default: true })
  @IsOptional()
  @IsBoolean()
  isPublic?: boolean;

  @ApiPropertyOptional({ minimum: 2, maximum: 4, default: 4 })
  @IsOptional()
  @IsInt()
  @Min(2)
  @Max(4)
  maxPlayers?: number;

  @ApiPropertyOptional({ minimum: 3, maximum: 15, default: 10 })
  @IsOptional()
  @IsInt()
  @Min(3)
  @Max(15)
  roundCount?: number;
}
