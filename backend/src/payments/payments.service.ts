import {BadRequestException, Body, Injectable, InternalServerErrorException, Logger} from '@nestjs/common';
import {PrismaService} from "../prisma.service";
import {CreatePaymentDto} from "./payments.dto";
import { HttpService } from '@nestjs/axios';
import { lastValueFrom } from 'rxjs';

@Injectable()
export class PaymentsService {
    private readonly logger = new Logger(PaymentsService.name);

    private readonly authString: string;
    constructor(
        private readonly prisma: PrismaService,
        private readonly httpService: HttpService
    ) {
        this.authString = Buffer.from(
            `${process.env.YOOKASSA_SHOP_ID}:${process.env.YOOKASSA_SECRET_KEY}`
        ).toString('base64');
    }

    private async createYookassaReceipt(paymentId: string, type: 'payment' | 'refund' = 'payment') {
        const payment = await this.prisma.payment.findUnique({
            where: { paymentId },
            include: {
                RentalRecord: {
                    include: {
                        Client: {
                            include: { User: true }
                        },
                        Coworking: true
                    }
                }
            }
        });

        if (!payment) throw new Error('Payment not found');

        const receiptData = {
            type,
            payment_id: paymentId,
            customer: {
                email: payment.RentalRecord.Client.email,
            },
            items: [{
                description: `Аренда коворкинга "${payment.RentalRecord.Coworking.name}"`,
                quantity: 1,
                amount: {
                    value: payment.amount.toFixed(2),
                    currency: "RUB"
                },
                vat_code: 1,
                payment_mode: 'full_payment',
                payment_subject: 'service'
            }],
            settlements: [{
                type: "cashless",
                amount: {
                    value: payment.amount.toFixed(2),
                    currency: "RUB"
                }
            }],
            send: true
        };

        const response = await lastValueFrom(
            this.httpService.post(
                'https://api.yookassa.ru/v3/receipts',
                receiptData,
                {
                    headers: {
                        'Idempotence-Key': crypto.randomUUID(),
                        'Authorization': `Basic ${this.authString}`,
                        'Content-Type': 'application/json'
                    }
                }
            )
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
                    include: { RentalRecord: true }
                });

                if (!payment) {
                    this.logger.error(`[REFUND ERROR] Payment not found: ${refund.payment_id}`);
                    throw new BadRequestException('Payment not found');
                }

                try {
                    const receipt = await this.createYookassaReceipt(refund.payment_id, 'refund');
                    await this.prisma.payment.update({
                        where: { id: payment.id },
                        data: { receiptId: receipt.id }
                    });
                } catch (receiptError) {
                    this.logger.error('Refund receipt error:', receiptError);
                }

                await this.prisma.$transaction([
                    this.prisma.payment.update({
                        where: { id: payment.id },
                        data: { paymentStatus: 'refunded' }
                    }),
                    this.prisma.rentalRecord.update({
                        where: { id: payment.rentalRecordId },
                        data: { status: 'refunded' }
                    })
                ]);
            } else {
                const paymentId = event.object.id;
                const payment = await this.prisma.payment.findUnique({
                    where: { paymentId },
                    include: { RentalRecord: true }
                });

                if (!payment) {
                    this.logger.error(`[PAYMENT ERROR] Payment not found: ${paymentId}`);
                    throw new BadRequestException('Payment not found');
                }

                if (payment.paymentStatus !== event.object.status) {
                    await this.prisma.payment.update({
                        where: { id: payment.id },
                        data: { paymentStatus: event.object.status }
                    });
                }

                switch (event.object.status) {
                    case 'succeeded':
                        try {
                            const receipt = await this.createYookassaReceipt(paymentId);
                            await this.prisma.payment.update({
                                where: { id: payment.id },
                                data: { receiptId: receipt.id }
                            });
                        } catch (receiptError) {
                            this.logger.error('Receipt error:', receiptError);
                        }

                        if (payment.RentalRecord?.id && payment.RentalRecord.status !== 'completed') {
                            await this.prisma.rentalRecord.update({
                                where: { id: payment.RentalRecord.id },
                                data: { status: 'completed' }
                            });
                        }
                        break;

                    case 'canceled':
                        await this.prisma.rentalRecord.update({
                            where: { id: payment.rentalRecordId },
                            data: { status: 'canceled' }
                        });
                        break;

                    case 'failed':
                        await this.prisma.rentalRecord.update({
                            where: { id: payment.rentalRecordId },
                            data: { status: 'failed' }
                        });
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
                RentalRecord: { clientId }
            },
            include: { RentalRecord: true }
        });

        if (!payment) throw new BadRequestException('Payment not found');

        // Отмена в ЮKassa
        const response = await lastValueFrom(
            this.httpService.post(
                `https://api.yookassa.ru/v3/payments/${paymentId}/refunds`,
                {},
                {
                    headers: {
                        'Idempotence-Key': crypto.randomUUID(),
                        'Authorization': `Basic ${this.authString}`,
                        'Content-Type': 'application/json'
                    }
                }
            )
        );

        await this.prisma.$transaction([
            this.prisma.payment.update({
                where: { id: payment.id },
                data: { paymentStatus: 'canceled' }
            }),
            this.prisma.rentalRecord.update({
                where: { id: payment.rentalRecordId },
                data: { status: 'canceled' }
            })
        ]);

        // Создание чека возврата
        try {
            const receipt = await this.createYookassaReceipt(paymentId, 'refund');
            await this.prisma.payment.update({
                where: { id: payment.id },
                data: { receiptId: receipt.id }
            });
        } catch (e) {
            console.error('Ошибка создания чека возврата:', e);
        }

        return { message: 'Payment canceled' };
    }

    async createPayment(roleId: string, dto: CreatePaymentDto, coworkingId: number) {
        try {
            // 1. Проверка доступности времени
            const { available } = await this.checkAvailability(coworkingId, dto.timeStart, dto.timeEnd);
            // if (!available) {
            //     throw new BadRequestException('Выбранное время недоступно');
            // }

            // 2. Поиск активной аренды
            const existingRental = await this.prisma.rentalRecord.findFirst({
                where: {
                    clientId: roleId,
                    coworkingId,
                    status: 'pending'
                },
                include: { Payment: true }
            });

            // 3. Отмена предыдущего платежа
            if (existingRental?.Payment) {
                try {
                    // Проверка статуса платежа
                    const paymentResponse = await lastValueFrom(
                        this.httpService.get(
                            `https://api.yookassa.ru/v3/payments/${existingRental.Payment.paymentId}`,
                            { headers: { Authorization: `Basic ${this.authString}` } }
                        )
                    );

                    if (paymentResponse.data.status === 'pending') {
                        await this.cancelExistingPayment(existingRental.Payment);
                    }
                } catch (e) {
                    this.logger.error('Ошибка отмены платежа:', e);
                }

                // Удаление старых записей
                await this.prisma.$transaction([
                    this.prisma.payment.delete({ where: { id: existingRental.Payment.id } }),
                    this.prisma.rentalRecord.delete({ where: { id: existingRental.id } })
                ]);
            }

            // 4. Получение данных
            const coworking = await this.prisma.coworking.findUnique({
                where: { id: coworkingId }
            });

            const client = await this.prisma.client.findUnique({
                where: { id: roleId },
                include: { User: true }
            });

            if (!coworking || !client) {
                throw new BadRequestException('Данные не найдены');
            }

            // 5. Расчет стоимости
            const durationHours = (new Date(dto.timeEnd).getTime() - new Date(dto.timeStart).getTime()) / 3_600_000;
            const amount = parseFloat((durationHours * coworking.price).toFixed(2));

            // 6. Формирование платежа
            const paymentPayload = {
                amount: {
                    value: amount.toFixed(2),
                    currency: "RUB"
                },
                capture: true,
                confirmation: {
                    type: "redirect",
                    return_url: "http://localhost:3001/coworkings"
                },
                description: `Аренда коворкинга ${coworking.name}`,
                receipt: {
                    customer: { email: client.email },
                    items: [{
                        description: `Аренда "${coworking.name}"`,
                        quantity: 1,
                        amount: {
                            value: amount.toFixed(2),
                            currency: "RUB"
                        },
                        vat_code: 1,
                        payment_subject: "service"
                    }]
                }
            };

            // 7. Отправка в ЮKassa
            const response = await lastValueFrom(
                this.httpService.post(
                    'https://api.yookassa.ru/v3/payments',
                    paymentPayload,
                    {
                        headers: {
                            'Idempotence-Key': crypto.randomUUID(),
                            'Authorization': `Basic ${this.authString}`,
                            'Content-Type': 'application/json'
                        }
                    }
                )
            );

            const paymentData = response.data;

            // 8. Сохранение данных
            const rentalRecord = await this.prisma.rentalRecord.create({
                data: {
                    clientId: roleId,
                    coworkingId,
                    date_of_rent: new Date(dto.timeStart),
                    time_start: dto.timeStart,
                    time_end: dto.timeEnd,
                    status: 'pending_payment'
                }
            });

            await this.prisma.payment.create({
                data: {
                    rentalRecordId: rentalRecord.id,
                    paymentId: paymentData.id,
                    paymentStatus: paymentData.status,
                    amount
                }
            });

            // 9. Создание чека при успехе
            if (paymentData.status === 'succeeded') {
                await this.createYookassaReceipt(paymentData.id);
            }

            return {
                confirmationUrl: paymentData.confirmation.confirmation_url,
                paymentId: paymentData.id
            };

        } catch (error) {
            this.logger.error('Ошибка создания платежа:', error);
            throw new InternalServerErrorException({
                error: 'Ошибка создания платежа',
                details: error.response?.data || error.message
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
                            'Authorization': `Basic ${this.authString}`,
                            'Content-Type': 'application/json'
                        }
                    }
                )
            );
        } catch (e) {
            this.logger.error('Ошибка отмены платежа:', e.response?.data || e.message);
            throw new InternalServerErrorException('Не удалось отменить платеж');
        }
    }

    async updatePaymentStatus(webhookData: any) {
        const paymentId = webhookData.object.id;
        const status = webhookData.object.status;

        const payment = await this.prisma.payment.update({
            where: { paymentId },
            data: { paymentStatus: status },
            include: { RentalRecord: true },
        });

        if (status === 'succeeded') {
            await this.prisma.rentalRecord.update({
                where: { id: payment.rentalRecordId },
                data: { status: 'done' },
            });
        }

        return { message: 'Payment status updated successfully' };
    }

    // async cancelPayment(roleId:string, paymentId: string) {
    //     const payment = await this.prisma.payment.findUnique({
    //         where:
    //             {
    //                 paymentId:paymentId,
    //                 RentalRecord:{
    //                     clientId:roleId
    //                 }
    //             },
    //         include:{
    //             RentalRecord:true
    //         }
    //     });
    //
    //     if (!payment) {
    //         throw new BadRequestException('Payment not found');
    //     }
    //
    //     if (payment.paymentStatus === 'succeeded') {
    //         throw new BadRequestException('Payment has already been succeeded');
    //     }
    //
    //     const response = await lastValueFrom(
    //         this.httpService.post(
    //             'https://api.yookassa.ru/v3/refunds',
    //             {
    //                 amount: {
    //                     value: payment.amount.toFixed(2),
    //                     currency: 'RUB',
    //                 },
    //                 payment_id: payment.paymentId,
    //             },
    //             {
    //                 headers: {
    //                     'Idempotence-Key': Math.random().toString(36).substring(2),
    //                     Authorization: `Basic ${Buffer.from(
    //                         `${process.env.YOOKASSA_SHOP_ID}:${process.env.YOOKASSA_SECRET_KEY}`,
    //                     ).toString('base64')}`,
    //                 },
    //             },
    //         ),
    //     );
    //
    //     if (response.status !== 200) {
    //         throw new BadRequestException('Failed to cancel payment');
    //     }
    //
    //     await this.prisma.payment.update({
    //         where: { paymentId },
    //         data: { paymentStatus: 'canceled' },
    //     });
    //
    //     return { message: 'Payment successfully canceled' };
    // }

    async getClientPayments(roleId: string, page: number = 1, pageSize: number = 12) {
        const client = await this.prisma.client.findUnique({
            where: { id: roleId },
        });

        if (!client) {
            throw new BadRequestException('Client not found');
        }

        const payments = await this.prisma.payment.findMany({
            where: {
                paymentStatus: 'succeeded',
                RentalRecord: { clientId: roleId },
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
            }
        });

        return payments.map(payment => ({
            coworkingName: payment.RentalRecord.Coworking.name,
            dateOfRent: payment.RentalRecord.date_of_rent,
            timeStart: payment.RentalRecord.time_start,
            timeEnd: payment.RentalRecord.time_end,
            amount: payment.amount,
            paymentId: payment.paymentId
        }));
    }


    async checkAvailability(
        coworkingId: number,
        start: Date,
        end: Date,
    ): Promise<{ available: boolean; busyTimes: string[] }> {
        console.log('=== checkAvailability START ===');
        console.log('Raw params:', {
            coworkingId,
            start: start.toISOString(),
            end:   end.toISOString(),
        });

        // 1) Нормализация дня через UTC-компоненты
        const year  = start.getUTCFullYear();
        const month = start.getUTCMonth();   // 0–11
        const date  = start.getUTCDate();    // 1–31

        // dayStart = локальная полночь этой даты
        const dayStart = new Date(year, month, date, 0, 0, 0, 0);
        // dayEnd = локальный конец дня
        const dayEnd   = new Date(year, month, date, 23, 59, 59, 999);

        console.log('Normalized local day interval:', {
            dayStart: dayStart.toISOString(),
            dayEnd:   dayEnd.toISOString(),
        });

        // 2) Берём рабочие часы из БД (UTC) и +3ч
        const cw = await this.prisma.coworking.findUnique({
            where: { id: coworkingId },
            select: { openingTime: true, closingTime: true },
        });
        if (!cw) {
            console.log('Coworking not found:', coworkingId);
            throw new BadRequestException('Коворкинг не найден');
        }
        console.log('Fetched coworking times (UTC):', {
            openingTime: cw.openingTime.toISOString(),
            closingTime: cw.closingTime.toISOString(),
        });

        const OFFSET = 3 * 60 * 60 * 1000;
        const openLocal  = new Date(new Date(cw.openingTime).getTime()  + OFFSET);
        const closeLocal = new Date(new Date(cw.closingTime).getTime() + OFFSET);
        console.log('  openingTime Local(+3h):', openLocal.toISOString());
        console.log('  closingTime Local(+3h):', closeLocal.toISOString());

        // 3) Строим рабочий интервал на нормализованный день
        const workStart = new Date(dayStart);
        workStart.setHours(openLocal.getHours(), openLocal.getMinutes(), 0, 0);
        const workEnd = new Date(dayStart);
        workEnd.setHours(closeLocal.getHours(), closeLocal.getMinutes(), 0, 0);
        console.log('Computed work interval:');
        console.log('  workStart:', workStart.toISOString());
        console.log('  workEnd:  ', workEnd.toISOString());

        // 4) Проверка, что [start, end] лежит внутри рабочих часов
        const isWithin = start.getTime() >= workStart.getTime()
            && end.getTime()   <= workEnd.getTime();
        console.log('isWithinWorkingHours ?', isWithin);

        // 5) Пересечения с бронированиями в этот день
        const overlapping = await this.prisma.rentalRecord.findMany({
            where: {
                coworkingId,
                status: { not: 'canceled' },
                OR: [{
                    time_start: { lte: dayEnd },
                    time_end:   { gte: dayStart },
                }],
            },
            select: { time_start: true, time_end: true },
        });
        console.log('Found overlapping records count:', overlapping.length);
        overlapping.forEach(r =>
            console.log('  record:', r.time_start.toISOString(), '–', r.time_end.toISOString())
        );

        // 6) Формируем busyTimes по 30 минут
        const busyTimes: string[] = [];
        for (const rec of overlapping) {
            let cursor = rec.time_start < dayStart ? new Date(dayStart) : new Date(rec.time_start);
            const recEnd = rec.time_end > dayEnd ? dayEnd : rec.time_end;
            while (cursor < recEnd) {
                busyTimes.push(cursor.toISOString());
                cursor = new Date(cursor.getTime() + 30 * 60 * 1000);
            }
        }
        console.log('Final busyTimes slots count:', busyTimes.length);

        const allDaySlots: string[] = [];
        const endOfDay = new Date(dayStart.getTime() + 24 * 60 * 60 * 1000);
        let fullCursor = new Date(dayStart);
        while (fullCursor < endOfDay) {
            allDaySlots.push(fullCursor.toISOString());
            fullCursor = new Date(fullCursor.getTime() + 30 * 60 * 1000);
        }

        console.log('All day slots count:', allDaySlots.length);

        console.log('=== checkAvailability END ===');
        return { available: overlapping.length === 0 && isWithin, busyTimes: allDaySlots };
    }

    async getReceipt(paymentId: string, clientId: string) {
        const payment = await this.prisma.payment.findFirst({
            where: {
                paymentId,
                RentalRecord: { clientId }
            }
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
                    { headers: { Authorization: `Basic ${this.authString}` } }
                )
            );
            return response.data;
        } catch (error) {
            throw new InternalServerErrorException('Failed to fetch receipt from YooKassa');
        }
    }
}
