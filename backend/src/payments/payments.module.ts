import { Module } from '@nestjs/common';
import { HttpModule } from '@nestjs/axios';
import { PaymentsController } from './payments.controller';
import { PaymentOrchestratorService } from './services/payment-orchestrator.service';
import { AvailabilityService } from './services/availability.service';
import { ReceiptService } from './services/receipt.service';
import { WebhookHandlerService } from './services/webhook-handler.service';
import { GoogleCalendarIntegrationService } from './services/google-calendar-integration.service';
import { NotificationOrchestratorService } from './services/notification-orchestrator.service';
import { RefundService } from './services/refund.service';
import { PaymentRepository } from './repositories/payment.repository';
import { RentalRepository } from './repositories/rental.repository';
import { YooKassaGateway } from './gateways/yookassa.gateway';
import { PrismaService } from '../prisma.service';
import { NotificationModule } from '../notifications/notifications.module';
import { CoworkingRepository } from '../coworkings/coworking.repository';
import { UserRepository } from '../repositories/user.repository';
import { QrCodeService } from '../qr-codes/qr-code.service';
import { MetricsModule } from '../metrics/metrics.module';
import { CacheModule } from '@nestjs/cache-manager';
import { GoogleCalendarModule } from '../google-calendar/google-calendar.module';
import { GoogleCalendarEventRepository } from '../google-calendar/google-calendar-event.repository';
import { RentalOrchestratorService } from './services/rental-orchestrator.service';
import { MultiDayExtensionService } from './services/multi-day-extension.service';

@Module({
  imports: [
    HttpModule,
    NotificationModule,
    MetricsModule,
    CacheModule.register({ ttl: 60 * 1000, max: 100 }),
    GoogleCalendarModule,
  ],
  controllers: [PaymentsController],
  providers: [
    PaymentOrchestratorService,
    MultiDayExtensionService,
    AvailabilityService,
    ReceiptService,
    WebhookHandlerService,
    GoogleCalendarIntegrationService,
    NotificationOrchestratorService,
    RefundService,
    RentalOrchestratorService,
    PaymentRepository,
    RentalRepository,
    CoworkingRepository,
    UserRepository,
    QrCodeService,
    PrismaService,
    GoogleCalendarEventRepository,
    { provide: 'PAYMENT_GATEWAY', useClass: YooKassaGateway },
  ],
})
export class PaymentsModule {}
