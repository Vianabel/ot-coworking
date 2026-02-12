import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma.service';
import { GoogleCalendarToken } from '@prisma/client';

@Injectable()
export class GoogleCalendarRepository {
  constructor(private prisma: PrismaService) {}

  async findByUserId(userId: string): Promise<GoogleCalendarToken | null> {
    return this.prisma.googleCalendarToken.findUnique({
      where: { userId },
    });
  }

  async upsert(
    userId: string,
    data: {
      accessToken: string;
      refreshToken?: string | null;
      expiryDate: Date;
      calendarId?: string | null;
    },
  ): Promise<GoogleCalendarToken> {
    return this.prisma.googleCalendarToken.upsert({
      where: { userId },
      update: {
        accessToken: data.accessToken,
        refreshToken: data.refreshToken ?? null,
        expiryDate: data.expiryDate,
        calendarId: data.calendarId ?? null,
      },
      create: {
        userId,
        accessToken: data.accessToken,
        refreshToken: data.refreshToken ?? null,
        expiryDate: data.expiryDate,
        calendarId: data.calendarId ?? null,
        autoAdd: false,
      },
    });
  }

  async updateAutoAdd(
    userId: string,
    autoAdd: boolean,
  ): Promise<GoogleCalendarToken> {
    return this.prisma.googleCalendarToken.update({
      where: { userId },
      data: { autoAdd },
    });
  }

  async delete(userId: string): Promise<void> {
    await this.prisma.googleCalendarToken.delete({
      where: { userId },
    });
  }
}
