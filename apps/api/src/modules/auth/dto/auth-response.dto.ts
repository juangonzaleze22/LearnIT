import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

import { PublicUserDto } from '../../users/user-response.dto';

export class AuthResponseDto {
  @ApiProperty()
  accessToken!: string;

  @ApiProperty({ example: 900 })
  expiresIn!: number;

  @ApiProperty({ type: PublicUserDto })
  user!: PublicUserDto;

  @ApiPropertyOptional({
    description: 'Solo se devuelve en clientes nativos; en web viaja en cookie HttpOnly.',
  })
  refreshToken?: string;
}
