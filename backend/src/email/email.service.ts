import * as dotenv from 'dotenv';
dotenv.config();
import { Injectable } from '@nestjs/common';
import * as nodemailer from 'nodemailer';
import * as sendgrid from '@sendgrid/mail';

@Injectable()
export class EmailService {
  private transporter: nodemailer.Transporter;
  private useSendGrid = process.env.USE_SENDGRID === 'true';

  constructor() {
    if (this.useSendGrid && process.env.SENDGRID_API_KEY) {
      sendgrid.setApiKey(process.env.SENDGRID_API_KEY);
    } else {
      this.transporter = nodemailer.createTransport({
        host: process.env.SMTP_HOST,
        port: Number(process.env.SMTP_PORT),
        secure: true,
        auth: {
          user: process.env.SMTP_USER,
          pass: process.env.SMTP_PASSWORD,
        },
      });
    }
  }

  async sendActivationLink(userEmail: string, activationLink: string) {
    const subject = 'Активация аккаунта на coworking ' + process.env.API_URL;
    const html = `
      <div>
        <h1>Для активации перейдите по ссылке</h1>
        <a href="${activationLink}">${activationLink}</a>
      </div>
    `;

    return this.sendEmail(userEmail, subject, html);
  }

  async sendRentalStartNotification(
    userEmail: string,
    userName: string,
    coworkingName: string,
    startTime: Date,
    endTime: Date,
  ) {
    const formattedStart = startTime.toLocaleString('ru-RU');
    const formattedEnd = endTime.toLocaleString('ru-RU');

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
  }

  async sendRentalEndNotification(
    userEmail: string,
    userName: string,
    coworkingName: string,
    startTime: Date,
    endTime: Date,
  ) {
    const formattedStart = startTime.toLocaleString('ru-RU');
    const formattedEnd = endTime.toLocaleString('ru-RU');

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
  }

  private async sendEmail(to: string, subject: string, html: string) {
    const fromEmail = process.env.SENDGRID_FROM_EMAIL || process.env.SMTP_USER;
    if (!fromEmail) throw new Error('Missing sender email');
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

      return true;
    } catch (error) {
      return false;
    }
  }
}
