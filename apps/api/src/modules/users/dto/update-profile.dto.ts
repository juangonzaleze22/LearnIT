import { Transform } from 'class-transformer';
import { IsIn, IsOptional, IsString, MaxLength, MinLength } from 'class-validator';
import { ApiPropertyOptional } from '@nestjs/swagger';

export class UpdateProfileDto {
  @ApiPropertyOptional({ minLength: 2, maxLength: 80 })
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsOptional()
  @IsString()
  @MinLength(2)
  @MaxLength(80)
  displayName?: string;

  @ApiPropertyOptional({ enum: ['es', 'es-ES', 'en-US', 'en-GB'] })
  @IsOptional()
  @IsIn(['es', 'es-ES', 'en-US', 'en-GB'])
  nativeLocale?: string;

  @ApiPropertyOptional({ enum: ['en-US', 'en-GB'] })
  @IsOptional()
  @IsIn(['en-US', 'en-GB'])
  targetLocale?: string;
}
