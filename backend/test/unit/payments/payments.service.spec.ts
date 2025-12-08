import { Test, TestingModule } from '@nestjs/testing';
import { PaymentsService } from '../../../src/payments/payments.service';
import { PaymentRepository } from '../../../src/payments/payment.repository';
import { CoworkingRepository } from '../../../src/coworkings/coworking.repository';
import { UserRepository } from '../../../src/repositories/user.repository';
import { QrCodeService } from '../../../src/qr-codes/qr-code.service';
import { NotificationService } from '../../../src/payments/notifications/notifications.service';
import { HttpService } from '@nestjs/axios';
import { CACHE_MANAGER } from '@nestjs/cache-manager';
import {
  BadRequestException,
  ForbiddenException,
  InternalServerErrorException,
  NotFoundException,
} from '@nestjs/common';
import { CreatePaymentDto } from '../../../src/dto/payments.dto';
import { PinoLogger } from 'nestjs-pino';
import { MetricsService } from '../../../src/metrics/metrics.service';
import { of, throwError } from 'rxjs';

const mockPaymentRepository = {
  findPaymentById: jest.fn(),
  findPaymentByYookassaId: jest.fn(),
  updateReceiptId: jest.fn(),
  updatePaymentAndRentalStatus: jest.fn(),
  updatePaymentStatus: jest.fn(),
  updateQRCodeData: jest.fn(),
  updateRentalStatus: jest.fn(),
  findUserPayment: jest.fn(),
  findPendingRental: jest.fn(),
  deletePaymentAndRental: jest.fn(),
  createRentalRecord: jest.fn(),
  createPaymentRecord: jest.fn(),
  findUserPayments: jest.fn(),
  countUserPayments: jest.fn(),
  findActiveRentals: jest.fn(),
  findPaymentForReceipt: jest.fn(),
  findCoworkingIdByPayment: jest.fn(),
  findActiveRentalsInRange: jest.fn(),
};

const mockCoworkingRepository = {
  getCoworkingByIdWithPicture: jest.fn(),
  getCoworkingByIdTime: jest.fn(),
};

const mockUserRepository = {
  getUserById: jest.fn(),
};

const mockQrCodeService = {
  generateAccessCode: jest.fn(),
  generateQRCodeData: jest.fn(),
};

const mockNotificationService = {
  sendImmediateStartNotification: jest.fn(),
};

const mockHttpService = {
  post: jest.fn(),
  get: jest.fn(),
};

const mockCacheManager = {
  get: jest.fn(),
  set: jest.fn(),
};

const mockPinoLogger = {
  info: jest.fn(),
  debug: jest.fn(),
  warn: jest.fn(),
  error: jest.fn(),
  setContext: jest.fn(),
} as unknown as jest.Mocked<PinoLogger>;

const mockMetricsService = {
  trackOperation: jest.fn(
      (
          entity: string,
          operation: string,
          userRole: string,
          action: () => Promise<any>,
      ) => {
        return action();
      },
  ),
} as unknown as jest.Mocked<MetricsService>;

describe('PaymentsService', () => {
  let service: PaymentsService;
  let paymentRepository: jest.Mocked<typeof mockPaymentRepository>;
  let coworkingRepository: jest.Mocked<typeof mockCoworkingRepository>;
  let userRepository: jest.Mocked<typeof mockUserRepository>;
  let qrCodeService: jest.Mocked<typeof mockQrCodeService>;
  let notificationService: jest.Mocked<typeof mockNotificationService>;
  let httpService: jest.Mocked<typeof mockHttpService>;
  let cacheManager: jest.Mocked<typeof mockCacheManager>;
  let metricsService: jest.Mocked<typeof mockMetricsService>;
  let logger: jest.Mocked<typeof mockPinoLogger>;

  const mockUserId = 'user-123';
  const mockCoworkingId = 1;
  const mockPaymentId = 'payment-123';
  const mockRentalId = 1;

  const mockCoworking = {
    id: mockCoworkingId,
    name: 'Test Coworking',
    price: 100,
    status: true,
  };

  const mockUser = {
    id: mockUserId,
    email: 'test@example.com',
    isActivated: true,
  };

  const mockPayment = {
    id: 1,
    paymentId: mockPaymentId,
    amount: 200,
    paymentStatus: 'succeeded',
    rentalRecordId: mockRentalId,
    RentalRecord: {
      id: mockRentalId,
      userId: mockUserId,
      coworkingId: mockCoworkingId,
      date_of_rent: new Date('2024-12-31'),
      time_start: new Date('2024-12-31T10:00:00'),
      time_end: new Date('2024-12-31T12:00:00'),
      status: 'pending_payment',
      User: mockUser,
      Coworking: mockCoworking,
    },
  };

  const mockYookassaResponse = {
    data: {
      id: 'yookassa-123',
      status: 'pending',
      confirmation: {
        confirmation_url: 'https://example.com/confirm',
      },
    },
  };

  const mockReceiptResponse = {
    data: {
      id: 'receipt-123',
      status: 'succeeded',
    },
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        PaymentsService,
        {
          provide: PaymentRepository,
          useValue: mockPaymentRepository,
        },
        {
          provide: CoworkingRepository,
          useValue: mockCoworkingRepository,
        },
        {
          provide: UserRepository,
          useValue: mockUserRepository,
        },
        {
          provide: QrCodeService,
          useValue: mockQrCodeService,
        },
        {
          provide: NotificationService,
          useValue: mockNotificationService,
        },
        {
          provide: HttpService,
          useValue: mockHttpService,
        },
        {
          provide: CACHE_MANAGER,
          useValue: mockCacheManager,
        },
        {
          provide: PinoLogger,
          useValue: mockPinoLogger,
        },
        {
          provide: MetricsService,
          useValue: mockMetricsService,
        },
      ],
    }).compile();

    service = module.get<PaymentsService>(PaymentsService);
    paymentRepository = module.get(PaymentRepository);
    coworkingRepository = module.get(CoworkingRepository);
    userRepository = module.get(UserRepository);
    qrCodeService = module.get(QrCodeService);
    notificationService = module.get(NotificationService);
    httpService = module.get(HttpService);
    cacheManager = module.get(CACHE_MANAGER);
    metricsService = module.get(MetricsService);
    logger = module.get(PinoLogger);

    mockHttpService.post.mockReturnValue(of(mockYookassaResponse));
    mockHttpService.get.mockReturnValue(of(mockReceiptResponse));
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('createPayment', () => {
    const createDto: CreatePaymentDto = {
      timeStart: new Date('2024-12-31T10:00:00'),
      timeEnd: new Date('2024-12-31T12:00:00'),
      dateOfRent: new Date('2024-12-31T12:00:00'),
    };

    it('should create payment successfully', async () => {
      paymentRepository.findPendingRental.mockResolvedValue(null);
      coworkingRepository.getCoworkingByIdWithPicture.mockResolvedValue(
          mockCoworking,
      );
      userRepository.getUserById.mockResolvedValue(mockUser);
      qrCodeService.generateAccessCode.mockReturnValue('123456');
      qrCodeService.generateQRCodeData.mockReturnValue('qr-code-data');
      paymentRepository.createRentalRecord.mockResolvedValue({
        id: mockRentalId,
        ...createDto,
      });
      paymentRepository.createPaymentRecord.mockResolvedValue(undefined);

      const result = await service.createPayment(
          mockUserId,
          createDto,
          mockCoworkingId,
          'user',
      );

      expect(result).toHaveProperty('confirmationUrl');
      expect(result).toHaveProperty('paymentId');
      expect(paymentRepository.findPendingRental).toHaveBeenCalledWith(
          mockUserId,
          mockCoworkingId,
      );
      expect(
          coworkingRepository.getCoworkingByIdWithPicture,
      ).toHaveBeenCalledWith(mockCoworkingId);
      expect(userRepository.getUserById).toHaveBeenCalledWith(mockUserId);
      expect(httpService.post).toHaveBeenCalled();
    });

    it('should throw NotFoundException when coworking not found', async () => {
      paymentRepository.findPendingRental.mockResolvedValue(null);
      coworkingRepository.getCoworkingByIdWithPicture.mockResolvedValue(null);

      await expect(
          service.createPayment(mockUserId, createDto, mockCoworkingId, 'user'),
      ).rejects.toThrow(NotFoundException);
    });

    it('should throw ForbiddenException when coworking is closed', async () => {
      paymentRepository.findPendingRental.mockResolvedValue(null);
      coworkingRepository.getCoworkingByIdWithPicture.mockResolvedValue({
        ...mockCoworking,
        status: false,
      });

      await expect(
          service.createPayment(mockUserId, createDto, mockCoworkingId, 'user'),
      ).rejects.toThrow(ForbiddenException);
    });

    it('should throw NotFoundException when user not found', async () => {
      paymentRepository.findPendingRental.mockResolvedValue(null);
      coworkingRepository.getCoworkingByIdWithPicture.mockResolvedValue(
          mockCoworking,
      );
      userRepository.getUserById.mockResolvedValue(null);

      await expect(
          service.createPayment(mockUserId, createDto, mockCoworkingId, 'user'),
      ).rejects.toThrow(NotFoundException);
    });

    it('should throw ForbiddenException when user email not activated', async () => {
      paymentRepository.findPendingRental.mockResolvedValue(null);
      coworkingRepository.getCoworkingByIdWithPicture.mockResolvedValue(
          mockCoworking,
      );
      userRepository.getUserById.mockResolvedValue({
        ...mockUser,
        isActivated: false,
      });

      await expect(
          service.createPayment(mockUserId, createDto, mockCoworkingId, 'user'),
      ).rejects.toThrow(ForbiddenException);
    });
  });

  describe('cancelPayment', () => {
    it('should cancel payment successfully', async () => {
      const futureDate = new Date();
      futureDate.setDate(futureDate.getDate() + 2);

      const mockPaymentWithFutureDate = {
        ...mockPayment,
        RentalRecord: {
          ...mockPayment.RentalRecord,
          date_of_rent: futureDate,
        },
      };

      paymentRepository.findUserPayment.mockResolvedValue(mockPaymentWithFutureDate);

      const result = await service.cancelPayment(
          mockUserId,
          mockPaymentId,
          'user',
      );

      expect(result).toEqual({ message: 'Payment canceled' });
      expect(paymentRepository.findUserPayment).toHaveBeenCalledWith(
          mockPaymentId,
          mockUserId,
      );
      expect(httpService.post).toHaveBeenCalled();
    });

    it('should throw NotFoundException when payment not found', async () => {
      paymentRepository.findUserPayment.mockResolvedValue(null);

      await expect(
          service.cancelPayment(mockUserId, mockPaymentId, 'user'),
      ).rejects.toThrow(NotFoundException);
    });

    it('should throw BadRequestException when cancellation time has passed', async () => {
      const pastRental = {
        ...mockPayment,
        RentalRecord: {
          ...mockPayment.RentalRecord,
          date_of_rent: new Date('2023-01-01'),
        },
      };
      paymentRepository.findUserPayment.mockResolvedValue(pastRental);

      await expect(
          service.cancelPayment(mockUserId, mockPaymentId, 'user'),
      ).rejects.toThrow(BadRequestException);
    });
  });

  describe('getUserPayments', () => {
    it('should return user payments successfully', async () => {
      const mockPayments = [mockPayment];
      userRepository.getUserById.mockResolvedValue(mockUser);
      paymentRepository.findUserPayments.mockResolvedValue(mockPayments);
      paymentRepository.countUserPayments.mockResolvedValue(1);

      const result = await service.getUserPayments(mockUserId, 'user', 1, 10);

      expect(result).toHaveProperty('items');
      expect(result).toHaveProperty('totalCount');
      expect(result.items).toHaveLength(1);
      expect(userRepository.getUserById).toHaveBeenCalledWith(mockUserId);
      expect(paymentRepository.findUserPayments).toHaveBeenCalledWith(
          mockUserId,
          1,
          10,
      );
      expect(paymentRepository.countUserPayments).toHaveBeenCalledWith(
          mockUserId,
      );
    });

    it('should throw NotFoundException when user not found', async () => {
      userRepository.getUserById.mockResolvedValue(null);

      await expect(service.getUserPayments(mockUserId, 'user')).rejects.toThrow(
          NotFoundException,
      );
    });
  });

  describe('checkAvailability', () => {
    const startDate = new Date('2024-12-31T10:00:00');
    const endDate = new Date('2024-12-31T12:00:00');

    it('should check availability successfully', async () => {
      coworkingRepository.getCoworkingByIdTime.mockResolvedValue({
        openingTime: new Date('1970-01-01T09:00:00'),
        closingTime: new Date('1970-01-01T18:00:00'),
      });
      paymentRepository.findActiveRentals.mockResolvedValue([]);

      const result = await service.checkAvailability(
          mockCoworkingId,
          startDate,
          endDate,
          'user',
      );

      expect(result).toHaveProperty('availableSlots');
      expect(result).toHaveProperty('workHours');
      expect(coworkingRepository.getCoworkingByIdTime).toHaveBeenCalledWith(
          mockCoworkingId,
      );
      expect(paymentRepository.findActiveRentals).toHaveBeenCalledWith(
          mockCoworkingId,
          startDate,
          endDate,
      );
    });

    it('should throw NotFoundException when coworking not found', async () => {
      coworkingRepository.getCoworkingByIdTime.mockResolvedValue(null);

      await expect(
          service.checkAvailability(mockCoworkingId, startDate, endDate, 'user'),
      ).rejects.toThrow(NotFoundException);
    });
  });

  describe('getReceipt', () => {
    it('should get receipt successfully', async () => {
      paymentRepository.findPaymentForReceipt.mockResolvedValue({
        receiptId: 'receipt-123',
      });

      const result = await service.getReceipt(
          mockPaymentId,
          mockUserId,
          'user',
      );

      expect(result).toBeDefined();
      expect(paymentRepository.findPaymentForReceipt).toHaveBeenCalledWith(
          mockPaymentId,
          mockUserId,
      );
      expect(httpService.get).toHaveBeenCalled();
    });

    it('should throw InternalServerErrorException when payment not found', async () => {
      paymentRepository.findPaymentForReceipt.mockResolvedValue(null);

      await expect(
          service.getReceipt(mockPaymentId, mockUserId, 'user'),
      ).rejects.toThrow(InternalServerErrorException);
    });

    it('should throw InternalServerErrorException when receipt not found', async () => {
      paymentRepository.findPaymentForReceipt.mockResolvedValue({
        receiptId: null,
      });

      await expect(
          service.getReceipt(mockPaymentId, mockUserId, 'user'),
      ).rejects.toThrow(InternalServerErrorException);
    });

    it('should handle HTTP errors gracefully', async () => {
      paymentRepository.findPaymentForReceipt.mockResolvedValue({
        receiptId: 'receipt-123',
      });
      mockHttpService.get.mockReturnValue(
          throwError(() => new Error('HTTP error')),
      );

      await expect(
          service.getReceipt(mockPaymentId, mockUserId, 'user'),
      ).rejects.toThrow(InternalServerErrorException);
    });
  });

  describe('getCoworkingByPayment', () => {
    it('should get coworking by payment successfully', async () => {
      paymentRepository.findCoworkingIdByPayment.mockResolvedValue(
          mockCoworkingId,
      );

      const result = await service.getCoworkingByPayment(
          mockPaymentId,
          mockUserId,
          'user',
      );

      expect(result).toBe(mockCoworkingId);
      expect(paymentRepository.findCoworkingIdByPayment).toHaveBeenCalledWith(
          mockPaymentId,
          mockUserId,
      );
    });

    it('should throw NotFoundException when coworking not found', async () => {
      paymentRepository.findCoworkingIdByPayment.mockResolvedValue(null);

      await expect(
          service.getCoworkingByPayment(mockPaymentId, mockUserId, 'user'),
      ).rejects.toThrow(NotFoundException);
    });
  });

  describe('getAvailableDates', () => {
    const startDate = new Date('2024-12-31');
    const endDate = new Date('2025-01-07');

    it('should return cached data when available', async () => {
      const cachedData = [
        {
          date: '2024-12-31',
          hasSlots: true,
          availableSlots: [],
          isToday: false,
        },
      ];
      cacheManager.get.mockResolvedValue(cachedData);

      const result = await service.getAvailableDates(
          mockCoworkingId,
          startDate,
          endDate,
          'user',
      );

      expect(result).toEqual(cachedData);
      expect(cacheManager.get).toHaveBeenCalled();
      expect(coworkingRepository.getCoworkingByIdTime).not.toHaveBeenCalled();
    });

    it('should calculate available dates when not cached', async () => {
      cacheManager.get.mockResolvedValue(null);
      coworkingRepository.getCoworkingByIdTime.mockResolvedValue({
        openingTime: new Date('1970-01-01T09:00:00'),
        closingTime: new Date('1970-01-01T18:00:00'),
      });
      paymentRepository.findActiveRentalsInRange.mockResolvedValue([]);
      cacheManager.set.mockResolvedValue(undefined);

      const result = await service.getAvailableDates(
          mockCoworkingId,
          startDate,
          endDate,
          'user',
      );

      expect(result).toBeDefined();
      expect(cacheManager.get).toHaveBeenCalled();
      expect(coworkingRepository.getCoworkingByIdTime).toHaveBeenCalledWith(
          mockCoworkingId,
      );
      expect(paymentRepository.findActiveRentalsInRange).toHaveBeenCalled();
      expect(cacheManager.set).toHaveBeenCalled();
    });

    it('should throw NotFoundException when coworking not found', async () => {
      cacheManager.get.mockResolvedValue(null);
      coworkingRepository.getCoworkingByIdTime.mockResolvedValue(null);

      await expect(
          service.getAvailableDates(mockCoworkingId, startDate, endDate, 'user'),
      ).rejects.toThrow(NotFoundException);
    });
  });

  describe('handleWebhook', () => {
    it('should handle refund webhook successfully', async () => {
      const webhookData = {
        event: 'refund.succeeded',
        object: { id: 'refund-123', payment_id: mockPaymentId },
      };
      paymentRepository.findPaymentByYookassaId.mockResolvedValue(mockPayment);

      await service.handleWebhook(webhookData, 'system');

      expect(paymentRepository.findPaymentByYookassaId).toHaveBeenCalledWith(
          mockPaymentId,
      );
    });

    it('should throw InternalServerErrorException on webhook processing error', async () => {
      const webhookData = {
        event: 'payment.succeeded',
        object: { id: mockPaymentId, status: 'succeeded' },
      };
      paymentRepository.findPaymentById.mockRejectedValue(
          new Error('Database error'),
      );

      await expect(
          service.handleWebhook(webhookData, 'system'),
      ).rejects.toThrow(InternalServerErrorException);
    });
  });

  describe('Edge cases', () => {
    it('should handle HTTP request errors in createPayment', async () => {
      paymentRepository.findPendingRental.mockResolvedValue(null);
      coworkingRepository.getCoworkingByIdWithPicture.mockResolvedValue(
          mockCoworking,
      );
      userRepository.getUserById.mockResolvedValue(mockUser);
      mockHttpService.post.mockReturnValue(
          throwError(() => new Error('YooKassa error')),
      );

      await expect(
          service.createPayment(
              mockUserId,
              {
                timeStart: new Date('2024-12-31T10:00:00'),
                timeEnd: new Date('2024-12-31T12:00:00'),
                dateOfRent: new Date('2024-12-31T12:00:00'),
              },
              mockCoworkingId,
              'user',
          ),
      ).rejects.toThrow(InternalServerErrorException);
    });

    it('should handle calculatePaymentAmount correctly', async () => {
      paymentRepository.findPendingRental.mockResolvedValue(null);
      coworkingRepository.getCoworkingByIdWithPicture.mockResolvedValue({
        ...mockCoworking,
        price: 100,
      });
      userRepository.getUserById.mockResolvedValue(mockUser);

      await service.createPayment(
          mockUserId,
          {
            timeStart: new Date('2024-12-31T10:00:00'),
            timeEnd: new Date('2024-12-31T12:00:00'),
            dateOfRent: new Date('2024-12-31T12:00:00'),
          },
          mockCoworkingId,
          'user',
      );

      expect(httpService.post).toHaveBeenCalledWith(
          'https://api.yookassa.ru/v3/payments',
          expect.objectContaining({
            amount: { value: '200.00', currency: 'RUB' },
          }),
          expect.any(Object),
      );
    });
  });
});