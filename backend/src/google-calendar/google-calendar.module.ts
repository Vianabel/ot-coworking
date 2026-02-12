import { Module } from '@nestjs/common';
import { GoogleCalendarController } from './google-calendar.controller';
import { GoogleCalendarService } from './google-calendar.service';
import { GoogleCalendarRepository } from './google-calendar.repository';
import { GoogleCalendarEventRepository } from './google-calendar-event.repository';
import { PrismaService } from '../prisma.service';
import { TokenModule } from '../auth/tokens/token.module';

@Module({
  imports: [TokenModule],
  controllers: [GoogleCalendarController],
  providers: [
    GoogleCalendarService,
    GoogleCalendarRepository,
    GoogleCalendarEventRepository,
    PrismaService,
  ],
  exports: [GoogleCalendarService, GoogleCalendarEventRepository],
})
export class GoogleCalendarModule {}
