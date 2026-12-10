import { IsOptional, IsString, IsUUID, MaxLength, MinLength } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class SaveWordDto {
  @ApiProperty({ example: 'sell yourself' })
  @IsString()
  @MinLength(1)
  @MaxLength(100)
  term!: string;

  @ApiProperty({ example: 'venderte, destacar tus fortalezas' })
  @IsString()
  @MinLength(1)
  @MaxLength(240)
  translationEs!: string;

  @ApiPropertyOptional({ example: '/sel jɔːrˈself/' })
  @IsOptional()
  @IsString()
  @MaxLength(160)
  ipa?: string;

  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @IsUUID()
  sceneId?: string;
}
