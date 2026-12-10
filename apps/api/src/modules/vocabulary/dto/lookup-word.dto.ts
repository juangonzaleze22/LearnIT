import { IsOptional, IsString, IsUUID, MaxLength, MinLength } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class LookupWordDto {
  @ApiProperty({ example: 'timekeeping' })
  @IsString()
  @MinLength(1)
  @MaxLength(100)
  term!: string;

  @ApiPropertyOptional({ example: 'Timekeeping is important to me.' })
  @IsOptional()
  @IsString()
  @MaxLength(500)
  sentence?: string;

  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @IsUUID()
  sceneId?: string;
}
