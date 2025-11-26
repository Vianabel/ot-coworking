import { Module } from '@nestjs/common';
import { ClientsService } from './clients.service';
import { ClientsController } from './clients.controller';
import { PrismaService } from '../prisma.service';
import { ClientRepository } from './client.repository';
import { EmailModule } from '../email/email.module';

@Module({
  controllers: [ClientsController],
  providers: [ClientsService, PrismaService, ClientRepository],
  imports: [EmailModule],
})
export class ClientsModule {}
