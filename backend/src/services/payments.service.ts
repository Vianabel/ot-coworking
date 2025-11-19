import {
  BadRequestException,
  Injectable,
  InternalServerErrorException,
  Logger,
} from '@nestjs/common';
import { PrismaService } from '../prisma.service';
import { CreatePaymentDto } from '../dto/payments.dto';
import { HttpService } from '@nestjs/axios';
import { lastValueFrom } from 'rxjs';
import * as crypto from 'crypto';
import { NotificationService } from './notifications.service';

@Injectable()
export class PaymentsService {
  private readonly logger = new Logger(PaymentsService.name);

  private readonly authString: string;

  constructor(
    private readonly prisma: PrismaService,
    private readonly httpService: HttpService,
    readonly notificationService: NotificationService,
  ) {
    this.authString = Buffer.from(
      `${process.env.YOOKASSA_SHOP_ID}:${process.env.YOOKASSA_SECRET_KEY}`,
    ).toString('base64');
  }

  private async createYookassaReceipt(
    paymentId: string,
    type: 'payment' | 'refund' = 'payment',
  ) {
    const payment = await this.prisma.payment.findUnique({
      where: { paymentId },
      include: {
        RentalRecord: {
          include: {
            User: true,
            Coworking: true,
          },
        },
      },
    });

    if (!payment) throw new Error('Payment not found');

    const receiptData = {
      type,
      payment_id: paymentId,
      customer: {
        email: payment.RentalRecord.User.email,
      },
      items: [
        {
          description: `Аренда коворкинга "${payment.RentalRecord.Coworking.name}"`,
          quantity: 1,
          amount: {
            value: payment.amount.toFixed(2),
            currency: 'RUB',
          },
          vat_code: 1,
          payment_mode: 'full_payment',
          payment_subject: 'service',
        },
      ],
      settlements: [
        {
          type: 'cashless',
          amount: {
            value: payment.amount.toFixed(2),
            currency: 'RUB',
          },
        },
      ],
      send: true,
    };

    const response = await lastValueFrom(
      this.httpService.post(
        'https://api.yookassa.ru/v3/receipts',
        receiptData,
        {
          headers: {
            'Idempotence-Key': crypto.randomUUID(),
            Authorization: `Basic ${this.authString}`,
            'Content-Type': 'application/json',
          },
        },
      ),
    );

    return response.data;
  }

  async handleWebhook(webhookData: any): Promise<void> {
    this.logger.log('Webhook received:', JSON.stringify(webhookData));
    try {
      const event = webhookData;

      if (event.event === 'refund.succeeded') {
        const refund = event.object;
        const payment = await this.prisma.payment.findFirst({
          where: { paymentId: refund.payment_id },
          include: {
            RentalRecord: {
              include: {
                Coworking: true,
                User: true,
              },
            },
          },
        });

        if (!payment) {
          this.logger.error(
            `[REFUND ERROR] Payment not found: ${refund.payment_id}`,
          );
          throw new BadRequestException('Payment not found');
        }

        try {
          const receipt = await this.createYookassaReceipt(
            refund.payment_id,
            'refund',
          );
          await this.prisma.payment.update({
            where: { id: payment.id },
            data: { receiptId: receipt.id },
          });
        } catch (receiptError) {
          this.logger.error('Refund receipt error:', receiptError);
        }

        await this.prisma.$transaction([
          this.prisma.payment.update({
            where: { id: payment.id },
            data: { paymentStatus: 'refunded' },
          }),
          this.prisma.rentalRecord.update({
            where: { id: payment.rentalRecordId },
            data: { status: 'refunded' },
          }),
        ]);
      } else {
        const paymentId = event.object.id;
        const payment = await this.prisma.payment.findUnique({
          where: { paymentId },
          include: {
            RentalRecord: {
              include: {
                Coworking: true,
                User: true,
              },
            },
          },
        });

        if (!payment) {
          this.logger.error(`[PAYMENT ERROR] Payment not found: ${paymentId}`);
          throw new BadRequestException('Payment not found');
        }

        if (payment.paymentStatus !== event.object.status) {
          await this.prisma.payment.update({
            where: { id: payment.id },
            data: { paymentStatus: event.object.status },
          });
        }

        switch (event.object.status) {
          case 'succeeded':
            if (!payment.qrCodeData || !payment.accessCode) {
              const accessCode = this.generateDeterministicAccessCode(
                payment.paymentId,
                payment.rentalRecordId,
                payment.RentalRecord.time_start,
                payment.RentalRecord.time_end,
              );

              const qrPayload = {
                paymentId: payment.paymentId,
                rentalRecordId: payment.rentalRecordId,
                coworkingId: payment.RentalRecord.coworkingId,
                userId: payment.RentalRecord.userId,
                accessCode,
                timestamp: new Date().toISOString(),
                timeStart: payment.RentalRecord.time_start,
                timeEnd: payment.RentalRecord.time_end,
              };

              const signature = crypto
                .createHmac(
                  'sha256',
                  process.env.QR_CODE_SECRET || 'default-secret',
                )
                .update(JSON.stringify(qrPayload))
                .digest('hex');

              const qrCodeData = JSON.stringify({
                ...qrPayload,
                signature,
              });

              await this.prisma.payment.update({
                where: { id: payment.id },
                data: {
                  qrCodeData,
                  accessCode,
                },
              });
            }

            try {
              const receipt = await this.createYookassaReceipt(paymentId);
              await this.prisma.payment.update({
                where: { id: payment.id },
                data: { receiptId: receipt.id },
              });
            } catch (receiptError) {
              this.logger.error('Receipt error:', receiptError);
            }

            if (
              payment.RentalRecord?.id &&
              payment.RentalRecord.status !== 'completed'
            ) {
              await this.prisma.rentalRecord.update({
                where: { id: payment.RentalRecord.id },
                data: { status: 'completed' },
              });
            }
            break;

          case 'canceled':
            await this.prisma.$transaction([
              this.prisma.payment.update({
                where: { id: payment.id },
                data: {
                  paymentStatus: 'canceled',
                  qrCodeData: null,
                  accessCode: null,
                },
              }),
              this.prisma.rentalRecord.update({
                where: { id: payment.rentalRecordId },
                data: { status: 'canceled' },
              }),
            ]);
            break;

          case 'failed':
            await this.prisma.$transaction([
              this.prisma.payment.update({
                where: { id: payment.id },
                data: {
                  paymentStatus: 'failed',
                  qrCodeData: null,
                  accessCode: null,
                },
              }),
              this.prisma.rentalRecord.update({
                where: { id: payment.rentalRecordId },
                data: { status: 'failed' },
              }),
            ]);
            break;
        }
      }
    } catch (error) {
      this.logger.error(`[WEBHOOK ERROR] ${error.message}`);
      throw new InternalServerErrorException('Internal error');
    }
  }

  async cancelPayment(clientId: string, paymentId: string) {
    const payment = await this.prisma.payment.findFirst({
      where: {
        paymentId,
        RentalRecord: { userId: clientId },
      },
      include: {
        RentalRecord: {
          include: {
            User: true,
            Coworking: true,
          },
        },
      },
    });

    if (!payment) throw new BadRequestException('Payment not found');

    const rentalDate = new Date(payment.RentalRecord.date_of_rent);
    const today = new Date();

    const rentalDateOnly = new Date(
      rentalDate.getFullYear(),
      rentalDate.getMonth(),
      rentalDate.getDate(),
    );
    const todayOnly = new Date(
      today.getFullYear(),
      today.getMonth(),
      today.getDate(),
    );

    if (rentalDateOnly <= todayOnly) {
      throw new BadRequestException(
        'Время отмены аренды уже истекло (можно отменить аренду, если день аренды ещё не наступил)',
      );
    }

    const paymentPayload = {
      amount: {
        value: payment.amount.toFixed(2),
        currency: 'RUB',
      },
      payment_id: payment.paymentId,
      receipt: {
        customer: {
          email: payment.RentalRecord.User.email,
        },
        items: [
          {
            description: `Возврат за аренду коворкинга ${payment.RentalRecord.Coworking.name}`,
            quantity: 1,
            amount: {
              value: payment.amount.toFixed(2),
              currency: 'RUB',
            },
            vat_code: 1,
            payment_subject: 'service',
            payment_mode: 'full_payment',
            payment_subject_industry_details: [],
          },
        ],
      },
    };

    const response = await lastValueFrom(
      this.httpService.post(
        'https://api.yookassa.ru/v3/refunds',
        paymentPayload,
        {
          headers: {
            'Idempotence-Key': crypto.randomUUID(),
            Authorization: `Basic ${this.authString}`,
            'Content-Type': 'application/json',
          },
        },
      ),
    );

    await this.prisma.$transaction([
      this.prisma.payment.update({
        where: { id: payment.id },
        data: {
          paymentStatus: 'canceled',
          qrCodeData: null,
          accessCode: null,
        },
      }),
      this.prisma.rentalRecord.update({
        where: { id: payment.rentalRecordId },
        data: { status: 'canceled' },
      }),
    ]);

    try {
      const receipt = await this.createYookassaReceipt(paymentId, 'refund');
      await this.prisma.payment.update({
        where: { id: payment.id },
        data: { receiptId: receipt.id },
      });
    } catch (e) {
      console.error('Ошибка создания чека возврата:', e);
    }

    return { message: 'Payment canceled' };
  }

  async createPayment(
    roleId: string,
    dto: CreatePaymentDto,
    coworkingId: number,
  ) {
    try {
      const existingRental = await this.prisma.rentalRecord.findFirst({
        where: {
          userId: roleId,
          coworkingId,
          status: 'pending',
        },
        include: { Payment: true },
      });

      if (existingRental?.Payment) {
        try {
          const paymentResponse = await lastValueFrom(
            this.httpService.get(
              `https://api.yookassa.ru/v3/payments/${existingRental.Payment.paymentId}`,
              { headers: { Authorization: `Basic ${this.authString}` } },
            ),
          );

          if (paymentResponse.data.status === 'pending') {
            await this.cancelExistingPayment(existingRental.Payment);
          }
        } catch (e) {
          this.logger.error('Ошибка отмены платежа:', e);
        }

        await this.prisma.$transaction([
          this.prisma.payment.delete({
            where: { id: existingRental.Payment.id },
          }),
          this.prisma.rentalRecord.delete({ where: { id: existingRental.id } }),
        ]);
      }

      const coworking = await this.prisma.coworking.findUnique({
        where: { id: coworkingId },
      });

      const client = await this.prisma.user.findUnique({
        where: { id: roleId },
      });

      if (!coworking || !client) {
        throw new BadRequestException('Данные не найдены');
      }

      if (coworking.status !== true) {
        throw new BadRequestException('Коворкинг закрыт на текущий момент!');
      }

      if (!client.isActivated) {
        throw new BadRequestException(
          'Почта не активирована, зайдите на почту и перейдите по ссылке для активации',
        );
      }

      if (client.email === null || client.email === '') {
        throw new BadRequestException('Укажите email чтобы совершить аренду');
      }

      const durationHours =
        (new Date(dto.timeEnd).getTime() - new Date(dto.timeStart).getTime()) /
        3_600_000;
      const amount = parseFloat((durationHours * coworking.price).toFixed(2));

      const paymentPayload = {
        amount: {
          value: amount.toFixed(2),
          currency: 'RUB',
        },
        capture: true,
        confirmation: {
          type: 'redirect',
          return_url: 'http://localhost:5173/coworkings',
        },
        description: `Аренда коворкинга ${coworking.name}`,
        receipt: {
          customer: { email: client.email },
          items: [
            {
              description: `Аренда "${coworking.name}"`,
              quantity: 1,
              amount: {
                value: amount.toFixed(2),
                currency: 'RUB',
              },
              vat_code: 1,
              payment_subject: 'service',
            },
          ],
        },
      };

      const response = await lastValueFrom(
        this.httpService.post(
          'https://api.yookassa.ru/v3/payments',
          paymentPayload,
          {
            headers: {
              'Idempotence-Key': crypto.randomUUID(),
              Authorization: `Basic ${this.authString}`,
              'Content-Type': 'application/json',
            },
          },
        ),
      );

      const paymentData = response.data;

      const rentalRecord = await this.prisma.rentalRecord.create({
        data: {
          userId: roleId,
          coworkingId,
          date_of_rent: new Date(dto.timeStart),
          time_start: dto.timeStart,
          time_end: dto.timeEnd,
          status: 'pending_payment',
        },
      });

      const accessCode = this.generateDeterministicAccessCode(
        paymentData.id,
        rentalRecord.id,
        dto.timeStart,
        dto.timeEnd,
      );

      const qrPayload = {
        paymentId: paymentData.id,
        rentalRecordId: rentalRecord.id,
        coworkingId: coworkingId,
        userId: roleId,
        accessCode,
        timestamp: new Date().toISOString(),
        timeStart: dto.timeStart,
        timeEnd: dto.timeEnd,
      };

      const signature = crypto
        .createHmac('sha256', process.env.QR_CODE_SECRET || 'default-secret')
        .update(JSON.stringify(qrPayload))
        .digest('hex');

      const qrCodeData = JSON.stringify({
        ...qrPayload,
        signature,
      });

      await this.prisma.payment.create({
        data: {
          rentalRecordId: rentalRecord.id,
          paymentId: paymentData.id,
          paymentStatus: paymentData.status,
          amount,
          qrCodeData,
          accessCode,
        },
      });

      if (paymentData.status === 'succeeded') {
        await this.createYookassaReceipt(paymentData.id);
      }

      const rentalStart = new Date(dto.timeStart);
      const now = new Date();
      const oneHourFromNow = new Date(now.getTime() + 60 * 60 * 1000);

      if (rentalStart <= oneHourFromNow) {
        this.notificationService
          .sendImmediateStartNotification(rentalRecord.id)
          .catch((error) =>
            this.logger.error('Immediate notification failed:', error),
          );
      }

      return {
        confirmationUrl: paymentData.confirmation.confirmation_url,
        paymentId: paymentData.id,
      };
    } catch (error) {
      this.logger.error('Ошибка создания платежа:', error);
      throw new InternalServerErrorException({
        error: 'Ошибка создания платежа, не введён email в профиле',
        details: error.response?.data || error.message,
      });
    }
  }

  private async cancelExistingPayment(payment: any) {
    try {
      await lastValueFrom(
        this.httpService.post(
          `https://api.yookassa.ru/v3/payments/${payment.paymentId}/cancel`,
          null,
          {
            headers: {
              'Idempotence-Key': crypto.randomUUID(),
              Authorization: `Basic ${this.authString}`,
              'Content-Type': 'application/json',
            },
          },
        ),
      );
    } catch (e) {
      this.logger.error(
        'Ошибка отмены платежа:',
        e.response?.data || e.message,
      );
      throw new InternalServerErrorException('Не удалось отменить платеж');
    }
  }

  async getClientPayments(
    roleId: string,
    page: number = 1,
    pageSize: number = 12,
  ) {
    const client = await this.prisma.user.findUnique({
      where: { id: roleId },
    });

    if (!client) {
      throw new BadRequestException('Client not found');
    }

    const payments = await this.prisma.payment.findMany({
      where: {
        paymentStatus: 'succeeded',
        RentalRecord: { userId: roleId },
      },
      include: {
        RentalRecord: {
          include: {
            Coworking: {
              select: {
                name: true,
              },
            },
          },
        },
      },
      skip: (page - 1) * pageSize,
      take: pageSize,
      orderBy: {
        createdAt: 'desc',
      },
    });

    return payments.map((payment) => ({
      coworkingName: payment.RentalRecord.Coworking.name,
      dateOfRent: payment.RentalRecord.date_of_rent,
      timeStart: payment.RentalRecord.time_start,
      timeEnd: payment.RentalRecord.time_end,
      amount: payment.amount,
      paymentId: payment.paymentId,
    }));
  }

  async checkAvailability(
    coworkingId: number,
    start: Date,
    end: Date,
  ): Promise<{
    availableSlots: Array<{ startHour: number; endHour: number }>;
    workHours: { open: number; close: number };
  }> {
    const cw = await this.prisma.coworking.findUnique({
      where: { id: coworkingId },
      select: { openingTime: true, closingTime: true },
    });
    if (!cw) throw new BadRequestException('Коворкинг не найден');

    const workStart = new Date(cw.openingTime).getUTCHours() + 3;
    const workEnd = new Date(cw.closingTime).getUTCHours() + 3;

    const bookings = await this.prisma.rentalRecord.findMany({
      where: {
        coworkingId,
        status: { not: 'canceled' },
        date_of_rent: {
          gte: start,
          lte: end,
        },
      },
      select: { time_start: true, time_end: true },
    });

    const busySlots = bookings.map((b) => ({
      start: new Date(b.time_start).getUTCHours() + 3,
      end: new Date(b.time_end).getUTCHours() + 3,
    }));

    const freeSlots: Array<{ startHour: number; endHour: number }> = [];
    let currentStart = workStart;

    [...busySlots]
      .sort((a, b) => a.start - b.start)
      .forEach((slot) => {
        if (currentStart < slot.start) {
          freeSlots.push({
            startHour: currentStart,
            endHour: slot.start,
          });
        }
        currentStart = Math.max(currentStart, slot.end);
      });

    if (currentStart < workEnd) {
      freeSlots.push({
        startHour: currentStart,
        endHour: workEnd,
      });
    }

    const result = {
      availableSlots: freeSlots,
      workHours: { open: workStart, close: workEnd },
    };

    console.log('Результат:', result);
    return result;
  }

  async getReceipt(paymentId: string, clientId: string) {
    const payment = await this.prisma.payment.findFirst({
      where: {
        paymentId,
        RentalRecord: { userId: clientId },
      },
    });

    if (!payment) {
      throw new BadRequestException('Payment not found');
    }

    if (!payment.receiptId) {
      throw new BadRequestException('Receipt not available');
    }

    try {
      const response = await lastValueFrom(
        this.httpService.get(
          `https://api.yookassa.ru/v3/receipts/${payment.receiptId}`,
          {
            headers: { Authorization: `Basic ${this.authString}` },
          },
        ),
      );
      return { ...response.data, paymentNumber: payment.id };
    } catch (error) {
      throw new InternalServerErrorException(
        'Failed to fetch receipt from YooKassa',
      );
    }
  }

  async getCoworkingId(paymentId: string, clientId: string) {
    const coworkingId: number | undefined = (
      await this.prisma.payment.findFirst({
        where: {
          paymentId,
          RentalRecord: { userId: clientId },
        },
        select: {
          RentalRecord: { select: { coworkingId: true } },
        },
      })
    )?.RentalRecord?.coworkingId;

    if (!coworkingId) {
      throw new BadRequestException('Coworking not found');
    }

    return coworkingId;
  }

  async getQRCode(paymentId: string, clientId: string) {
    const payment = await this.prisma.payment.findFirst({
      where: {
        paymentId,
        RentalRecord: { userId: clientId },
      },
      include: {
        RentalRecord: {
          include: {
            Coworking: true,
          },
        },
      },
    });

    if (!payment) {
      throw new BadRequestException('Payment not found');
    }

    if (payment.paymentStatus !== 'succeeded') {
      throw new BadRequestException(
        'QR-код доступен только для успешных платежей',
      );
    }

    if (!payment.qrCodeData || !payment.accessCode) {
      throw new BadRequestException(
        'QR-код еще не сгенерирован для этого платежа',
      );
    }

    return {
      signedData: payment.qrCodeData,
      accessCode: payment.accessCode,
    };
  }

  private generateDeterministicAccessCode(
    paymentId: string,
    rentalRecordId: number,
    timeStart: Date,
    timeEnd: Date,
  ): string {
    const dataString = `${paymentId}-${rentalRecordId}-${timeStart.getTime()}-${timeEnd.getTime()}`;

    const hash = crypto
      .createHmac('sha256', process.env.QR_CODE_SECRET || 'default-secret')
      .update(dataString)
      .digest('hex');

    const numericHash = parseInt(hash.substring(0, 6), 16);

    const sixDigitCode = (numericHash % 1000000).toString().padStart(6, '0');

    return sixDigitCode;
  }

  async validateQRCode(signedData: string) {
    try {
      const data = JSON.parse(signedData);

      const expectedSignature = crypto
        .createHmac('sha256', process.env.QR_CODE_SECRET || 'default-secret')
        .update(JSON.stringify({ ...data, signature: undefined }))
        .digest('hex');

      if (data.signature !== expectedSignature) {
        throw new BadRequestException('Invalid signature');
      }

      const rental = await this.prisma.rentalRecord.findUnique({
        where: { id: data.rentalRecordId },
        include: { Coworking: true, Payment: true, User: true },
      });

      if (!rental || rental.status !== 'completed') {
        throw new BadRequestException('Rental is not active');
      }

      const now = new Date();
      const startTime = new Date(rental.time_start);
      const endTime = new Date(rental.time_end);

      if (now < startTime || now > endTime) {
        throw new BadRequestException('Rental time is not valid');
      }

      return {
        valid: true,
        rental: {
          coworkingName: rental.Coworking.name,
          timeStart: rental.time_start,
          timeEnd: rental.time_end,
          userName: rental.User.name,
        },
      };
    } catch (error) {
      throw new BadRequestException('Invalid QR code');
    }
  }

  async validateAccessCode(accessCode: string) {
    try {
      const activeRentals = await this.prisma.rentalRecord.findMany({
        where: {
          status: 'completed',
          time_start: { lte: new Date() },
          time_end: { gte: new Date() },
        },
        include: {
          Coworking: true,
          User: true,
          Payment: true,
        },
      });

      for (const rental of activeRentals) {
        if (!rental.Payment) continue;

        const expectedCode = this.generateDeterministicAccessCode(
          rental.Payment.paymentId,
          rental.id,
          rental.time_start,
          rental.time_end,
        );

        if (expectedCode === accessCode) {
          return {
            valid: true,
            rental: {
              coworkingName: rental.Coworking.name,
              timeStart: rental.time_start,
              timeEnd: rental.time_end,
              userName: rental.User.name,
              paymentId: rental.Payment.paymentId,
            },
          };
        }
      }

      throw new BadRequestException('Invalid access code');
    } catch (error) {
      if (error instanceof BadRequestException) {
        throw error;
      }
      throw new BadRequestException('Error validating access code');
    }
  }
}
