import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma.service';
import { User } from '@prisma/client';
import * as bcrypt from 'bcrypt';

@Injectable()
export class UserRepository {
  constructor(private prisma: PrismaService) {}

  async findUserByEmail(email: string) {
    return this.prisma.user.findUnique({ where: { email: email } });
  }

  async findUserByGoogleId(googleId: string) {
    return this.prisma.user.findUnique({ where: { googleId } });
  }

  async findUserByActivationLink(activationLink: string) {
    return this.prisma.user.findUnique({
      where: { activationLink: activationLink },
    });
  }

  async findUserById(id: string) {
    return this.prisma.user.findUnique({ where: { id: id } });
  }

  async createUser(
    email: string,
    password: string,
    activationLink?: string,
    isActivated: boolean = false,
    googleId?: string,
  ) {
    return this.prisma.user.create({
      data: {
        email,
        password,
        activationLink,
        isActivated,
        googleId,
      },
    });
  }

  async updateUser(id: string, data: Partial<User>) {
    return this.prisma.user.update({
      where: { id },
      data,
    });
  }

  async updateActivationLink(activationLink: string) {
    return this.prisma.user.update({
      where: { activationLink: activationLink },
      data: { isActivated: true },
    });
  }

  async submitPassword(password: string, userId: string): Promise<boolean> {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { password: true },
    });

    if (!user) {
      return false;
    }

    return await bcrypt.compare(password, user.password);
  }
}
