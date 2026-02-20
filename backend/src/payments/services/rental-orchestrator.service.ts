import { Injectable, NotFoundException } from '@nestjs/common';
import { RentalRepository } from '../repositories/rental.repository';
import { UserRepository } from '../../repositories/user.repository';
import { PaymentRepository } from '../repositories/payment.repository';
import { PinoLogger } from 'nestjs-pino';

@Injectable()
export class RentalOrchestratorService {
  constructor(
    private readonly rentalRepository: RentalRepository,
    private readonly paymentRepository: PaymentRepository,
    private readonly userRepository: UserRepository,
    private readonly logger: PinoLogger,
  ) {
    this.logger.setContext(RentalOrchestratorService.name);
  }

  async getUserRentals(
    userId: string,
    page: number,
    pageSize: number,
    filters: any,
  ) {
    const user = await this.userRepository.getUserById(userId);
    if (!user) throw new NotFoundException('Пользователь не найден');

    const { rentals, totalCount } =
      await this.rentalRepository.findUserRentalsWithFilters(
        userId,
        page,
        pageSize,
        filters,
      );

    const now = new Date();
    const items = rentals.map((rental) => {
      const totalAmount = rental.Payment.reduce((sum, p) => sum + p.amount, 0);
      const payments = rental.Payment.map((p) => ({
        paymentId: p.paymentId,
        amount: p.amount,
        createdAt: p.createdAt,
        receiptId: p.receiptId,
        metadata: p.metadata,
      }));

      const isCurrent =
        rental.time_end >= now &&
        !['canceled', 'refunded'].includes(rental.status);

      return {
        rentalId: rental.id,
        coworkingId: rental.Coworking.id,
        coworkingName: rental.Coworking.name,
        pricePerHour: rental.Coworking.price,
        dateOfRent: rental.date_of_rent,
        timeStart: rental.time_start,
        timeEnd: rental.time_end,
        amount: totalAmount,
        paymentId: payments[0]?.paymentId || null,
        payments,
        status: rental.status,
        isCurrent,
        isMultiDay: rental.isMultiDay || false,
        userId: rental.userId,
      };
    });

    return { items, totalCount };
  }

  async getCoworkingByPayment(
    paymentId: string,
    userId: string,
  ): Promise<number> {
    const coworkingId = await this.paymentRepository.findCoworkingIdByPayment(
      paymentId,
      userId,
    );

    if (!coworkingId) throw new NotFoundException('Коворкинг не найден');
    return coworkingId;
  }
}
