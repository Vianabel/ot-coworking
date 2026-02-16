import * as dotenv from 'dotenv';
dotenv.config();
import { Inject, Injectable } from '@nestjs/common';
import * as nodemailer from 'nodemailer';
import * as sendgrid from '@sendgrid/mail';
import { PinoLogger } from 'nestjs-pino';
import { LogExecution } from '../decorators/log.decorator';
import { MetricsService } from '../metrics/metrics.service';

@Injectable()
export class EmailService {
  private transporter: nodemailer.Transporter;
  private useSendGrid = process.env.USE_SENDGRID === 'true';

  constructor(
    @Inject(PinoLogger) private readonly logger: PinoLogger,
    private readonly metricsService: MetricsService,
  ) {
    this.logger.setContext(EmailService.name);
    if (this.useSendGrid && process.env.SENDGRID_API_KEY) {
      this.logger.info('Инициализация SendGrid для отправки email');
      sendgrid.setApiKey(process.env.SENDGRID_API_KEY);
      this.logger.debug('SendGrid API ключ установлен');
    } else {
      this.logger.info('Инициализация SMTP транспорта для отправки email', {
        host: process.env.SMTP_HOST,
        port: process.env.SMTP_PORT,
        user: process.env.SMTP_USER ? '***' : 'не указан',
      });

      this.transporter = nodemailer.createTransport({
        host: process.env.SMTP_HOST,
        port: Number(process.env.SMTP_PORT),
        secure: true,
        auth: {
          user: process.env.SMTP_USER,
          pass: process.env.SMTP_PASSWORD,
        },
      });

      this.logger.info('Email сервис успешно инициализирован', {
        provider: this.useSendGrid ? 'SendGrid' : 'SMTP',
      });
    }
  }

  @LogExecution()
  async sendActivationLink(userEmail: string, activationLink: string) {
    return this.metricsService.trackOperation<boolean>(
      'email',
      'send_activation_link',
      'system',
      async () => {
        this.logger.info(`Отправка ссылки активации на email: ${userEmail}`, {
          email: userEmail,
          activationLink,
        });

        const subject =
          'Активация аккаунта на coworking ' + process.env.API_URL;
        const html = `
          <div>
            <h1>Для активации перейдите по ссылке</h1>
            <a href="${activationLink}">${activationLink}</a>
          </div>
        `;

        return this.sendEmail(userEmail, subject, html);
      },
    );
  }

  @LogExecution()
  async sendRentalStartNotification(
    userEmail: string,
    userName: string,
    coworkingName: string,
    startTime: Date,
    endTime: Date,
  ) {
    return this.metricsService.trackOperation<boolean>(
      'email',
      'send_rental_start_notification',
      'system',
      async () => {
        const formattedStart = startTime.toLocaleString('ru-RU');
        const formattedEnd = endTime.toLocaleString('ru-RU');

        this.logger.info('Отправка уведомления о начале аренды', {
          userEmail,
          userName,
          coworkingName,
          startTime: formattedStart,
          endTime: formattedEnd,
        });

        const subject = `Начало аренды в коворкинге ${coworkingName}`;
        const html = `
          <div>
            <h1>Уважаемый(ая) ${userName}, ваша аренда начинается!</h1>
            <p><strong>Коворкинг:</strong> ${coworkingName}</p>
            <p><strong>Время начала:</strong> ${formattedStart}</p>
            <p><strong>Время окончания:</strong> ${formattedEnd}</p>
            <p>Желаем продуктивной работы!</p>
          </div>
        `;

        return this.sendEmail(userEmail, subject, html);
      },
    );
  }

  @LogExecution()
  async sendRentalEndNotification(
    userEmail: string,
    userName: string,
    coworkingName: string,
    startTime: Date,
    endTime: Date,
  ) {
    return this.metricsService.trackOperation<boolean>(
      'email',
      'send_rental_end_notification',
      'system',
      async () => {
        const formattedStart = startTime.toLocaleString('ru-RU');
        const formattedEnd = endTime.toLocaleString('ru-RU');

        this.logger.info('Отправка уведомления о завершении аренды', {
          userEmail,
          userName,
          coworkingName,
          startTime: formattedStart,
          endTime: formattedEnd,
        });

        const subject = `Завершение аренды в коворкинге ${coworkingName}`;
        const html = `
          <div>
            <h1>Уважаемый(ая) ${userName}, ваша аренда завершена!</h1>
            <p><strong>Коворкинг:</strong> ${coworkingName}</p>
            <p><strong>Время начала:</strong> ${formattedStart}</p>
            <p><strong>Время окончания:</strong> ${formattedEnd}</p>
            <p>Благодарим за использование нашего сервиса!</p>
            <p>Оставьте отзыв о вашем опыте.</p>
          </div>
        `;

        return this.sendEmail(userEmail, subject, html);
      },
    );
  }

  async sendPasswordResetEmail(
    to: string,
    resetLink: string,
  ): Promise<boolean> {
    return this.metricsService.trackOperation<boolean>(
      'email',
      'send_password_reset',
      'system',
      async () => {
        const subject = 'Сброс пароля на сайте коворкинга';
        const html = `
        <div>
          <h1>Сброс пароля</h1>
          <p>Для сброса пароля перейдите по ссылке:</p>
          <a href="${resetLink}">${resetLink}</a>
          <p>Ссылка действительна в течение 1 часа.</p>
          <p>Если вы не запрашивали сброс пароля, просто проигнорируйте это письмо.</p>
        </div>
      `;
        return this.sendEmail(to, subject, html);
      },
    );
  }

  @LogExecution()
  private async sendEmail(to: string, subject: string, html: string) {
    const fromEmail = process.env.SENDGRID_FROM_EMAIL || process.env.SMTP_USER;
    if (!fromEmail) {
      this.logger.error('Отсутствует email отправителя');
      throw new Error('Missing sender email');
    }

    this.logger.debug('Отправка email', {
      from: fromEmail,
      to,
      subject,
      provider: this.useSendGrid ? 'SendGrid' : 'SMTP',
    });

    try {
      if (this.useSendGrid) {
        await sendgrid.send({
          from: fromEmail,
          to,
          subject,
          html,
        });
      } else {
        await this.transporter.sendMail({
          from: process.env.SMTP_USER,
          to,
          subject,
          text: '',
          html,
        });
      }

      this.logger.info('Email успешно отправлен', {
        to,
        subject,
        provider: this.useSendGrid ? 'SendGrid' : 'SMTP',
      });

      return true;
    } catch (error) {
      this.logger.error('Ошибка отправки email', {
        error: error.message,
        stack: error.stack,
        to,
        subject,
        provider: this.useSendGrid ? 'SendGrid' : 'SMTP',
      });

      return false;
    }
  }
}
