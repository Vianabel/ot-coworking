import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma.service';
import { CreatePaymentDto } from '../dto/payments.dto';

@Injectable()
export class PaymentRepository {
  constructor(private readonly prisma: PrismaService) {}

  async findPaymentById(paymentId: string) {
    return this.prisma.payment.findUnique({
      where: { paymentId },
      include: { RentalRecord: { include: { User: true, Coworking: true } } },
    });
  }

  async findPaymentByYookassaId(paymentId: string) {
    return this.prisma.payment.findFirst({
      where: { paymentId },
      include: { RentalRecord: { include: { Coworking: true, User: true } } },
    });
  }

  async updateReceiptId(paymentId: number, receiptId: string) {
    await this.prisma.payment.update({
      where: { id: paymentId },
      data: { receiptId },
    });
  }

  async updatePaymentAndRentalStatus(
    paymentId: number,
    rentalRecordId: number,
    status: string,
  ) {
    await this.prisma.$transaction([
      this.prisma.payment.update({
        where: { id: paymentId },
        data: { paymentStatus: status },
      }),
      this.prisma.rentalRecord.update({
        where: { id: rentalRecordId },
        data: { status },
      }),
    ]);
  }

  async updatePaymentStatus(paymentId: number, paymentStatus: string) {
    await this.prisma.payment.update({
      where: { id: paymentId },
      data: { paymentStatus },
    });
  }

  async updateQRCodeData(
    paymentId: number,
    qrCodeData: string,
    accessCode: string,
  ) {
    await this.prisma.payment.update({
      where: { id: paymentId },
      data: { qrCodeData, accessCode },
    });
  }

  async updateRentalStatus(rentalId: number, status: string) {
    await this.prisma.rentalRecord.update({
      where: { id: rentalId },
      data: { status },
    });
  }

  async findUserPayment(paymentId: string, userId: string) {
    return this.prisma.payment.findFirst({
      where: { paymentId, RentalRecord: { userId } },
      include: { RentalRecord: { include: { User: true, Coworking: true } } },
    });
  }

  async findPendingRental(userId: string, coworkingId: number) {
    return this.prisma.rentalRecord.findFirst({
      where: { userId, coworkingId, status: 'pending' },
      include: { Payment: true },
    });
  }

  async deletePaymentAndRental(paymentId: number, rentalId: number) {
    await this.prisma.$transaction([
      this.prisma.payment.delete({ where: { id: paymentId } }),
      this.prisma.rentalRecord.delete({ where: { id: rentalId } }),
    ]);
  }

  async createRentalRecord(
    userId: string,
    coworkingId: number,
    dto: CreatePaymentDto,
  ) {
    return this.prisma.rentalRecord.create({
      data: {
        userId,
        coworkingId,
        date_of_rent: new Date(dto.timeStart),
        time_start: dto.timeStart,
        time_end: dto.timeEnd,
        status: 'pending_payment',
      },
    });
  }

  async createPaymentRecord(
    rentalId: number,
    paymentId: string,
    paymentStatus: string,
    amount: number,
    qrCodeData: string,
    accessCode: string,
  ) {
    await this.prisma.payment.create({
      data: {
        rentalRecordId: rentalId,
        paymentId,
        paymentStatus,
        amount,
        qrCodeData,
        accessCode,
      },
    });
  }

  async findUserPayments(userId: string, page: number, pageSize: number) {
    return this.prisma.payment.findMany({
      where: { paymentStatus: 'succeeded', RentalRecord: { userId } },
      include: {
        RentalRecord: { include: { Coworking: { select: { name: true } } } },
      },
      skip: (page - 1) * pageSize,
      take: pageSize,
      orderBy: { createdAt: 'desc' },
    });
  }

  async findActiveRentals(coworkingId: number, start: Date, end: Date) {
    return this.prisma.rentalRecord.findMany({
      where: {
        coworkingId,
        status: { not: 'canceled' },
        date_of_rent: { gte: start, lte: end },
      },
      select: { time_start: true, time_end: true },
    });
  }

  async findPaymentForReceipt(paymentId: string, userId: string) {
    return this.prisma.payment.findFirst({
      where: { paymentId, RentalRecord: { userId } },
    });
  }

  async findCoworkingIdByPayment(paymentId: string, userId: string) {
    const payment = await this.prisma.payment.findFirst({
      where: { paymentId, RentalRecord: { userId } },
      select: { RentalRecord: { select: { coworkingId: true } } },
    });
    return payment?.RentalRecord?.coworkingId;
  }

  async findPaymentWithDetails(paymentId: string, userId: string) {
    return this.prisma.payment.findFirst({
      where: { paymentId, RentalRecord: { userId } },
      include: { RentalRecord: { include: { Coworking: true } } },
    });
  }

  async findRentalWithDetails(rentalId: number) {
    return this.prisma.rentalRecord.findUnique({
      where: { id: rentalId },
      include: { Coworking: true, Payment: true, User: true },
    });
  }

  async findActiveRentalsWithDetails() {
    return this.prisma.rentalRecord.findMany({
      where: {
        status: 'completed',
        time_start: { lte: new Date() },
        time_end: { gte: new Date() },
      },
      include: { Coworking: true, User: true, Payment: true },
    });
  }
}
