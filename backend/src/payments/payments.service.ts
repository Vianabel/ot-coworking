import {BadRequestException, Injectable } from '@nestjs/common';
import {PrismaService} from "../prisma.service";
import {CreatePaymentDto} from "./payments.dto";
import { HttpService } from '@nestjs/axios';
import { lastValueFrom } from 'rxjs';

@Injectable()
export class PaymentsService {
    constructor(
        private readonly prisma: PrismaService,
        private readonly httpService: HttpService
    ) {}

    async createPayment(roleId: string, dto: CreatePaymentDto, coworkingId: number) {
        const coworking = await this.prisma.coworking.findUnique({
            where: { id: coworkingId },
        });

        if (!coworking) {
            throw new BadRequestException('Coworking space not found');
        }

        const client = await this.prisma.client.findUnique({
            where: { id:roleId },
        });

        if (!client) {
            throw new BadRequestException('Client not found');
        }

        const pricing = await this.prisma.pricing.findFirst({
            where: { coworkingId: coworkingId },
        });

        if (!pricing) {
            throw new BadRequestException('Pricing for coworking space not found');
        }

        const timeDifference = (new Date(dto.timeEnd).getTime() - new Date(dto.timeStart).getTime()) / (1000 * 60 * 60);
        const amount = timeDifference * pricing.price;

        const response = await lastValueFrom(
            this.httpService.post(
                'https://api.yookassa.ru/v3/payments',
                {
                    amount: {
                        value: amount.toFixed(2),
                        currency: 'RUB',
                    },
                    capture:true,
                    confirmation: {
                        type: 'redirect',
                        return_url: 'https://your-redirect-url.com',//TODO:redirect
                    },
                    description: `Payment for coworking ${coworking.id}`,
                },
                {
                    headers: {
                        'Idempotence-Key': Math.random().toString(36).substring(2),
                        Authorization: `Basic ${Buffer.from(
                            `${process.env.YOOKASSA_SHOP_ID}:${process.env.YOOKASSA_SECRET_KEY}`,
                        ).toString('base64')}`,
                    },
                },
            ),
        );

        const paymentData = response.data;

        const rentalRecord = await this.prisma.rentalRecord.create({
            data: {
                clientId: roleId,
                coworkingId: coworkingId,
                date_of_rent: dto.dateOfRent,
                time_start: dto.timeStart,
                time_end: dto.timeEnd,
                status: 'pending',
            },
        });

        const payment = await this.prisma.payment.create({
            data: {
                rentalRecordId: rentalRecord.id,
                paymentId: paymentData.id, // ID платежа из ЮКасса
                paymentStatus: paymentData.status,
                amount,
            },
        });

        return {
            paymentId: payment.paymentId,
            paymentStatus: payment.paymentStatus,
            confirmationUrl: paymentData.confirmation.confirmation_url, // URL для переадресации пользователя
        };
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

    async cancelPayment(roleId:string, paymentId: string) {
        const payment = await this.prisma.payment.findUnique({
            where:
                {
                    paymentId:paymentId,
                    RentalRecord:{
                        clientId:roleId
                    }
                },
            include:{
                RentalRecord:true
            }
        });

        if (!payment) {
            throw new BadRequestException('Payment not found');
        }

        if (payment.paymentStatus === 'succeeded') {
            throw new BadRequestException('Payment has already been succeeded');
        }

        const response = await lastValueFrom(
            this.httpService.post(
                'https://api.yookassa.ru/v3/refunds',
                {
                    amount: {
                        value: payment.amount.toFixed(2),
                        currency: 'RUB',
                    },
                    payment_id: payment.paymentId,
                },
                {
                    headers: {
                        'Idempotence-Key': Math.random().toString(36).substring(2),
                        Authorization: `Basic ${Buffer.from(
                            `${process.env.YOOKASSA_SHOP_ID}:${process.env.YOOKASSA_SECRET_KEY}`,
                        ).toString('base64')}`,
                    },
                },
            ),
        );

        if (response.status !== 200) {
            throw new BadRequestException('Failed to cancel payment');
        }

        await this.prisma.payment.update({
            where: { paymentId },
            data: { paymentStatus: 'canceled' },
        });

        return { message: 'Payment successfully canceled' };
    }

    async getClientPayments(roleId: string) {
        const client = await this.prisma.client.findUnique({
            where: { id: roleId },
        });

        if (!client) {
            throw new BadRequestException('Client not found');
        }

        const payments = await this.prisma.payment.findMany({
            where: {
                RentalRecord: { clientId: roleId },
            },
            include: {
                RentalRecord: true,
            },
        });

        return payments.map(payment => ({
            coworkingId: payment.RentalRecord.coworkingId,
            dateOfRent: payment.RentalRecord.date_of_rent,
            timeStart: payment.RentalRecord.time_start,
            timeEnd: payment.RentalRecord.time_end,
            amount: payment.amount,
        }));
    }

}
