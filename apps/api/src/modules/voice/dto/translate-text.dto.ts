import { ApiProperty } from '@nestjs/swagger';
import { IsString, MaxLength, MinLength } from 'class-validator';

export class TranslateTextDto {
  @ApiProperty({ example: 'What achievement would you mention in that interview?' })
  @IsString()
  @MinLength(1)
  @MaxLength(2000)
  text!: string;
}
