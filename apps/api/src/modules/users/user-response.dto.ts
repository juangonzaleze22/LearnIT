import type { CefrLevel } from '@prisma/client';
import { ApiProperty } from '@nestjs/swagger';

export class PublicUserDto {
  @ApiProperty({ format: 'uuid' })
  id!: string;

  @ApiProperty({ format: 'email' })
  email!: string;

  @ApiProperty()
  displayName!: string;

  @ApiProperty()
  nativeLocale!: string;

  @ApiProperty()
  targetLocale!: string;

  @ApiProperty({ enum: ['A1', 'A2', 'B1', 'B2', 'C1'], nullable: true })
  estimatedCefr!: CefrLevel | null;

  @ApiProperty()
  createdAt!: string;

  @ApiProperty({ description: 'Indica si la cuenta tiene contraseña local.' })
  hasPassword!: boolean;
}
