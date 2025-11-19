import { Module } from '@nestjs/common';
import { ClientsService } from '../services/clients.service';
import { ClientsController } from '../controllers/clients.controller';
import { PrismaService } from '../prisma.service';
import { ClientRepository } from '../repositories/client.repository';
import { EmailModule } from './email.module';

@Module({
  controllers: [ClientsController],
  providers: [ClientsService, PrismaService, ClientRepository],
  imports: [EmailModule],
})
export class ClientsModule {}
