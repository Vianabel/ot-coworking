import * as dotenv from 'dotenv';
dotenv.config();
import { Injectable } from '@nestjs/common';
import * as nodemailer from 'nodemailer';

@Injectable()
export class EmailService {
  private transporter: nodemailer.Transporter;
  constructor() {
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
  async sendActivationLink(userEmail: string, activationLink: string) {
    await this.transporter.sendMail({
      from: process.env.SMTP_USER,
      to: userEmail,
      subject: 'Активация аккаутна на coworking ' + process.env.API_URL,
      text: '',
      html: `
            <div>
                <h1>Для активации перейдите по ссылке</h1>
                <a href="${activationLink}">${activationLink}</a>
            </div>
            `,
    });
  }
}
