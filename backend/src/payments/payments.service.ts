import {
    BadRequestException,
    Body,
    ForbiddenException,
    Injectable,
    InternalServerErrorException,
    Logger, NotFoundException
} from '@nestjs/common';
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
        // Поиск платежа
        const payment = await this.prisma.payment.findFirst({
            where: {
                paymentId,
                RentalRecord: { clientId }
            },
            include: { RentalRecord: true }
        });

        if (!payment) throw new BadRequestException('Payment not found');

        const rentalDate = new Date(payment.RentalRecord.date_of_rent);
        const today = new Date();

        const rentalDateOnly = new Date(rentalDate.getFullYear(), rentalDate.getMonth(), rentalDate.getDate());
        const todayOnly = new Date(today.getFullYear(), today.getMonth(), today.getDate());

        if (rentalDateOnly <= todayOnly) {
            throw new BadRequestException('Время отмены аренды уже истекло(можно отменить аренду, если день аренды ещё не наступил)');
        }

        const paymentForClient = await this.prisma.payment.findUnique({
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

        if (!paymentForClient) throw new BadRequestException('Payment not found');

        // Формируем payload для возврата
        const paymentPayload = {
            amount: {
                value: payment.amount.toFixed(2),
                currency: "RUB"
            },
            payment_id: payment.paymentId,
            receipt: {
                customer: {
                    email: paymentForClient.RentalRecord.Client.email,
                },
                items: [
                    {
                        description: `Возврат за аренду коворкинга ${payment.RentalRecord.coworkingId}`,
                        quantity: 1,
                        amount: {
                            value: payment.amount.toFixed(2),
                            currency: 'RUB'
                        },
                        vat_code: 1,
                        payment_subject: "service",
                        payment_mode: "full_payment",
                        payment_subject_industry_details: []
                    }
                ]
            }
        };

        // Отправляем запрос на возврат через эндпоинт refunds
        const response = await lastValueFrom(
            this.httpService.post(
                'https://api.yookassa.ru/v3/refunds',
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

        // Обновляем статус оплаты и записи аренды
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

        // Создание чека возврата (завершающий шаг)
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
            // const { available } = await this.checkAvailability(coworkingId, dto.timeStart, dto.timeEnd);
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

            if(coworking.status !== true){
                throw new BadRequestException('Коворкинг закрыт на текущий момент!');
            }

            if (client.email === null || client.email === '') {
                throw new BadRequestException('Укажите email чтобы совершить аренду');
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
                    return_url: "http://localhost/coworkings"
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
                error: 'Ошибка создания платежа, не введён email в профиле',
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

    // async getClientPaymentById(roleId: string, paymentId: string){
    //     const client = await this.prisma.client.findUnique({
    //         where: { id: roleId },
    //     });
    //
    //     if (!client) {
    //         throw new BadRequestException('Client not found');
    //     }
    //
    //     const isClientPayment = await this.prisma.payment.findUnique({
    //         where: {paymentId: paymentId},
    //         include: {
    //             RentalRecord:{
    //             select: {clientId:true}
    //             }},
    //     })
    //
    //     if (!isClientPayment) {
    //         throw new NotFoundException('Платёж не найден');
    //     }
    //
    //     console.log(isClientPayment.RentalRecord.clientId, roleId)
    //     if(isClientPayment.RentalRecord.clientId !== roleId){
    //         throw new ForbiddenException('Доступ запрещён')
    //     }
    //
    //     return isClientPayment;
    // }

    async checkAvailability(
        coworkingId: number,
        start: Date,
        end: Date,
    ): Promise<{
        availableSlots: Array<{ startHour: number; endHour: number }>;
        workHours: { open: number; close: number };
    }> {
        // 1. Получаем данные коворкинга
        const cw = await this.prisma.coworking.findUnique({
            where: { id: coworkingId },
            select: { openingTime: true, closingTime: true },
        });
        if (!cw) throw new BadRequestException('Коворкинг не найден');

        // 2. Рассчитываем рабочие часы (UTC+3)
        const workStart = new Date(cw.openingTime).getUTCHours() + 3;
        const workEnd = new Date(cw.closingTime).getUTCHours() + 3;

        // 3. Получаем существующие бронирования
        const bookings = await this.prisma.rentalRecord.findMany({
            where: {
                coworkingId,
                status: { not: 'canceled' },
                date_of_rent: {
                    gte: start,
                    lte: end,
                }
            },
            select: { time_start: true, time_end: true }
        });

        // 4. Формируем занятые интервалы
        const busySlots = bookings.map(b => ({
            start: new Date(b.time_start).getUTCHours() + 3,
            end: new Date(b.time_end).getUTCHours() + 3
        }));

        // 5. Генерируем свободные слоты
        const freeSlots: Array<{ startHour: number; endHour: number }> = [];
        let currentStart = workStart;

        // Сортируем и обрабатываем бронирования
        [...busySlots]
            .sort((a, b) => a.start - b.start)
            .forEach(slot => {
                if (currentStart < slot.start) {
                    freeSlots.push({
                        startHour: currentStart,
                        endHour: slot.start
                    });
                }
                currentStart = Math.max(currentStart, slot.end);
            });

        // Добавляем оставшийся интервал
        if (currentStart < workEnd) {
            freeSlots.push({
                startHour: currentStart,
                endHour: workEnd
            });
        }

        const result = {
            availableSlots: freeSlots,
            workHours: { open: workStart, close: workEnd }
        };

        console.log('Результат:', result);
        return result;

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
