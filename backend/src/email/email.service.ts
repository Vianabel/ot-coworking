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
    coworkingAddress: string,
    startTime: Date,
    endTime: Date,
    isMultiDay: boolean = false,
    hasTomorrowRental: boolean = false,
  ) {
    return this.metricsService.trackOperation<boolean>(
      'email',
      'send_rental_start_notification',
      'system',
      async () => {
        const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:5173';
        
        const dateStr = startTime.toLocaleDateString('ru-RU', {
          day: 'numeric',
          month: 'long',
          year: 'numeric',
        });
        
        const startTimeStr = startTime.toLocaleTimeString('ru-RU', {
          hour: '2-digit',
          minute: '2-digit',
        });
        
        const endTimeStr = endTime.toLocaleTimeString('ru-RU', {
          hour: '2-digit',
          minute: '2-digit',
        });

        this.logger.info('Отправка уведомления о начале аренды', {
          userEmail,
          userName,
          coworkingName,
          startTime,
          endTime,
          isMultiDay,
        });

        const subject = `🎉 Аренда в коворкинге ${coworkingName} начинается ${dateStr}!`;
        
        const html = `
          <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
            <div style="background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); padding: 30px; border-radius: 10px; text-align: center; margin-bottom: 20px;">
              <h1 style="color: white; margin: 0; font-size: 24px;">${userName}, ваша аренда начинается!</h1>
            </div>
            
            <div style="background: #f8f9fa; padding: 25px; border-radius: 10px; margin-bottom: 20px;">
              <h2 style="color: #333; margin-top: 0;">📍 ${coworkingName}</h2>
              <p style="color: #666; line-height: 1.6;">
                <strong>Адрес:</strong> ${coworkingAddress}<br>
                <strong>Дата:</strong> ${dateStr}<br>
                <strong>Время:</strong> ${startTimeStr} - ${endTimeStr}
              </p>
            </div>
            
            ${isMultiDay ? `
            <div style="background: #fff3cd; padding: 15px; border-radius: 8px; border-left: 4px solid #ffc107; margin-bottom: 20px;">
              <p style="color: #856404; margin: 0;">
                <strong>📅 Многодневная аренда</strong><br>
                Не забудьте, что у вас арендовано это же время в последующие дни.
              </p>
            </div>
            ` : ''}
            
            ${hasTomorrowRental ? `
            <div style="background: #d1ecf1; padding: 15px; border-radius: 8px; border-left: 4px solid #17a2b8; margin-bottom: 20px;">
              <p style="color: #0c5460; margin: 0;">
                <strong>⏰ Напоминание</strong><br>
                Не забудьте прийти завтра в то же время!
              </p>
            </div>
            ` : ''}
            
            <div style="text-align: center; margin: 30px 0;">
              <a href="${frontendUrl}/coworkings" 
                 style="background: #667eea; color: white; padding: 12px 30px; text-decoration: none; border-radius: 5px; display: inline-block; font-weight: bold;">
                Перейти к коворкингу
              </a>
            </div>
            
            <p style="color: #666; text-align: center; font-size: 14px;">
              Желаем продуктивной работы! ✨<br>
              <small>Если у вас возникли вопросы, просто ответьте на это письмо.</small>
            </p>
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
    coworkingAddress: string,
    startTime: Date,
    endTime: Date,
    isMultiDay: boolean = false,
  ) {
    return this.metricsService.trackOperation<boolean>(
      'email',
      'send_rental_end_notification',
      'system',
      async () => {
        const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:5173';
        
        const dateStr = startTime.toLocaleDateString('ru-RU', {
          day: 'numeric',
          month: 'long',
          year: 'numeric',
        });
        
        const startTimeStr = startTime.toLocaleTimeString('ru-RU', {
          hour: '2-digit',
          minute: '2-digit',
        });
        
        const endTimeStr = endTime.toLocaleTimeString('ru-RU', {
          hour: '2-digit',
          minute: '2-digit',
        });

        this.logger.info('Отправка уведомления о завершении аренды', {
          userEmail,
          userName,
          coworkingName,
          startTime,
          endTime,
          isMultiDay,
        });

        const subject = `✅ Аренда в ${coworkingName} завершена`;
        
        const html = `
          <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
            <div style="background: linear-gradient(135deg, #11998e 0%, #38ef7d 100%); padding: 30px; border-radius: 10px; text-align: center; margin-bottom: 20px;">
              <h1 style="color: white; margin: 0; font-size: 24px;">${userName}, аренда завершена!</h1>
            </div>
            
            <div style="background: #f8f9fa; padding: 25px; border-radius: 10px; margin-bottom: 20px;">
              <h2 style="color: #333; margin-top: 0;">📍 ${coworkingName}</h2>
              <p style="color: #666; line-height: 1.6;">
                <strong>Адрес:</strong> ${coworkingAddress}<br>
                <strong>Дата:</strong> ${dateStr}<br>
                <strong>Время:</strong> ${startTimeStr} - ${endTimeStr}
              </p>
            </div>
            
            ${isMultiDay ? `
            <div style="background: #d4edda; padding: 15px; border-radius: 8px; border-left: 4px solid #28a745; margin-bottom: 20px;">
              <p style="color: #155724; margin: 0;">
                <strong>🎉 Отлично!</strong><br>
                Надеемся, многодневная аренда прошла продуктивно.
              </p>
            </div>
            ` : ''}
            
            <div style="background: #fff3cd; padding: 20px; border-radius: 8px; border-left: 4px solid #ffc107; margin-bottom: 20px;">
              <h3 style="color: #856404; margin-top: 0;">💬 Поделитесь впечатлениями</h3>
              <p style="color: #856404; margin-bottom: 15px;">
                Ваш отзыв поможет нам стать лучше и подскажет другим пользователям, стоит ли бронировать этот коворкинг.
              </p>
              <a href="${frontendUrl}/coworkings" 
                 style="background: #ffc107; color: #333; padding: 12px 30px; text-decoration: none; border-radius: 5px; display: inline-block; font-weight: bold;">
                Оставить отзыв
              </a>
            </div>
            
            <p style="color: #666; text-align: center; font-size: 14px;">
              Благодарим за использование нашего сервиса! 🙏<br>
              <small>Ждём вас снова!</small>
            </p>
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
