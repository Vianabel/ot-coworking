import { Injectable } from '@nestjs/common';
import { NotificationService } from '../../notifications/notifications.service';
import { PinoLogger } from 'nestjs-pino';

@Injectable()
export class NotificationOrchestratorService {
  constructor(
    private readonly notificationService: NotificationService,
    private readonly logger: PinoLogger,
  ) {
    this.logger.setContext(NotificationOrchestratorService.name);
  }

  async sendImmediateIfNeeded(rentalRecord: any): Promise<void> {
    if (!rentalRecord) {
      this.logger.warn('Запись аренды не найдена для отправки уведомления');
      return;
    }

    const rentalStart = new Date(rentalRecord.time_start);
    const now = new Date();
    const oneHourFromNow = new Date(now.getTime() + 60 * 60 * 1000);

    if (rentalStart <= oneHourFromNow) {
      this.logger.info('Отправка немедленного уведомления', {
        rentalId: rentalRecord.id,
      });
      this.notificationService
        .sendImmediateStartNotification(rentalRecord.id)
        .catch((error) => {
          this.logger.error('Ошибка отправки уведомления', {
            rentalId: rentalRecord.id,
            error: error.message,
          });
        });
    }
  }
}
