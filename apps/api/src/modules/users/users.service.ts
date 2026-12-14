import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import type { User } from '@prisma/client';

import { PrismaService } from '../../prisma/prisma.service';
import { PasswordService } from '../auth/password.service';
import type { UpdateProfileDto } from './dto/update-profile.dto';
import type { PublicUserDto } from './user-response.dto';

@Injectable()
export class UsersService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly passwordService: PasswordService,
  ) {}

  async create(data: {
    email: string;
    passwordHash: string;
    displayName: string;
  }): Promise<User> {
    try {
      return await this.prisma.user.create({
        data: {
          email: data.email,
          passwordHash: data.passwordHash,
          displayName: data.displayName,
        },
      });
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
        throw new ConflictException('Ya existe una cuenta con ese correo.');
      }

      throw error;
    }
  }

  async createGoogleUser(data: {
    email: string;
    googleId: string;
    displayName: string;
  }): Promise<User> {
    try {
      return await this.prisma.user.create({
        data: {
          email: data.email,
          googleId: data.googleId,
          displayName: data.displayName,
        },
      });
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
        throw new ConflictException('Ya existe una cuenta con ese correo.');
      }

      throw error;
    }
  }

  findById(id: string): Promise<User | null> {
    return this.prisma.user.findUnique({ where: { id } });
  }

  findByEmail(email: string): Promise<User | null> {
    return this.prisma.user.findUnique({ where: { email } });
  }

  findByGoogleId(googleId: string): Promise<User | null> {
    return this.prisma.user.findUnique({ where: { googleId } });
  }

  async linkGoogleAccount(userId: string, googleId: string): Promise<User> {
    try {
      return await this.prisma.user.update({
        where: { id: userId },
        data: { googleId },
      });
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError) {
        if (error.code === 'P2002') {
          throw new ConflictException('Esta cuenta ya está vinculada a otro usuario de Google.');
        }

        if (error.code === 'P2025') {
          throw new NotFoundException('Usuario no encontrado.');
        }
      }

      throw error;
    }
  }

  async updateProfile(userId: string, data: UpdateProfileDto): Promise<User> {
    try {
      return await this.prisma.user.update({
        where: { id: userId },
        data: {
          displayName: data.displayName,
          nativeLocale: data.nativeLocale,
          targetLocale: data.targetLocale,
        },
      });
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2025') {
        throw new NotFoundException('Usuario no encontrado.');
      }

      throw error;
    }
  }

  async verifyPassword(userId: string, password: string): Promise<User> {
    const user = await this.findById(userId);

    if (!user) {
      throw new NotFoundException('Usuario no encontrado.');
    }

    const matches = await this.passwordService.verify(password, user.passwordHash);

    if (!matches) {
      throw new BadRequestException('La contraseña actual no es correcta.');
    }

    return user;
  }

  async updatePasswordHash(userId: string, passwordHash: string): Promise<void> {
    try {
      await this.prisma.user.update({
        where: { id: userId },
        data: { passwordHash },
      });
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2025') {
        throw new NotFoundException('Usuario no encontrado.');
      }

      throw error;
    }
  }

  async updateEmail(userId: string, email: string): Promise<User> {
    try {
      return await this.prisma.user.update({
        where: { id: userId },
        data: { email },
      });
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError) {
        if (error.code === 'P2002') {
          throw new ConflictException('Ese correo ya está en uso.');
        }

        if (error.code === 'P2025') {
          throw new NotFoundException('Usuario no encontrado.');
        }
      }

      throw error;
    }
  }

  async deleteAccount(userId: string): Promise<void> {
    try {
      await this.prisma.user.delete({ where: { id: userId } });
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2025') {
        throw new NotFoundException('Usuario no encontrado.');
      }

      throw error;
    }
  }

  toPublicUser(user: User): PublicUserDto {
    return {
      id: user.id,
      email: user.email,
      displayName: user.displayName,
      nativeLocale: user.nativeLocale,
      targetLocale: user.targetLocale,
      estimatedCefr: user.estimatedCefr,
      createdAt: user.createdAt.toISOString(),
      hasPassword: user.passwordHash !== null,
    };
  }
}
