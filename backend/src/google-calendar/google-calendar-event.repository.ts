import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma.service';
import { GoogleCalendarEvent } from '@prisma/client';

@Injectable()
export class GoogleCalendarEventRepository {
  constructor(private prisma: PrismaService) {}

  async create(data: {
    userId: string;
    rentalRecordId: number;
    googleEventId: string;
    allEventIds?: string[];
  }): Promise<GoogleCalendarEvent> {
    return this.prisma.googleCalendarEvent.create({
      data: {
        userId: data.userId,
        rentalRecordId: data.rentalRecordId,
        googleEventId: data.googleEventId,
        allEventIds: data.allEventIds,
        status: 'active',
      },
    });
  }

  async findByRentalRecordId(
    rentalRecordId: number,
  ): Promise<GoogleCalendarEvent | null> {
    return this.prisma.googleCalendarEvent.findUnique({
      where: { rentalRecordId },
    });
  }

  async deleteByRentalRecordId(rentalRecordId: number): Promise<void> {
    await this.prisma.googleCalendarEvent.delete({
      where: { rentalRecordId },
    });
  }
}
