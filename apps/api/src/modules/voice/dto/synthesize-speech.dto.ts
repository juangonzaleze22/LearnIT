import { ApiProperty } from '@nestjs/swagger';
import { IsString, MaxLength, MinLength } from 'class-validator';

export class SynthesizeSpeechDto {
  @ApiProperty({ example: 'achievement' })
  @IsString()
  @MinLength(1)
  @MaxLength(600)
  text!: string;
}
