import { Test, TestingModule } from '@nestjs/testing';
import { PaymentsController } from '../../../src/payments/payments.controller';
import { PaymentsService } from '../../../src/payments/payments.service';
import { CreatePaymentDto } from '../../../src/dto/payments.dto';
import {
  BadRequestException,
  ForbiddenException,
  NotFoundException,
} from '@nestjs/common';
import { PinoLogger } from 'nestjs-pino';

const mockPaymentsService = {
  getUserPayments: jest.fn(),
  getReceipt: jest.fn(),
  getCoworkingByPayment: jest.fn(),
  createPayment: jest.fn(),
  handleWebhook: jest.fn(),
  cancelPayment: jest.fn(),
  checkAvailability: jest.fn(),
  getAvailableDates: jest.fn(),
};

const mockPinoLogger: Partial<PinoLogger> = {
  info: jest.fn(),
  error: jest.fn(),
  debug: jest.fn(),
  warn: jest.fn(),
  setContext: jest.fn(),
};

describe('PaymentsController', () => {
  let controller: PaymentsController;
  let service: typeof mockPaymentsService;
  let logger: typeof mockPinoLogger;

  const mockUserId = 'user-123';
  const mockCoworkingId = 1;
  const mockPaymentId = 'payment-123';

  const mockRequest = {
    user: {
      id: mockUserId,
    },
  };

  const mockUserPayments = {
    items: [
      {
        coworkingName: 'Test Coworking',
        dateOfRent: new Date('2024-01-01'),
        timeStart: new Date('2024-01-01T10:00:00'),
        timeEnd: new Date('2024-01-01T12:00:00'),
        amount: 200,
        paymentId: mockPaymentId,
      },
    ],
    totalCount: 1,
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [PaymentsController],
      providers: [
        {
          provide: PaymentsService,
          useValue: mockPaymentsService,
        },
        {
          provide: PinoLogger,
          useValue: mockPinoLogger,
        },
      ],
    }).compile();

    controller = module.get<PaymentsController>(PaymentsController);
    service = module.get(PaymentsService);
    logger = module.get(PinoLogger);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('GET /payments', () => {
    it('should return user payments successfully', async () => {
      service.getUserPayments.mockResolvedValue(mockUserPayments);

      const result = await controller.getUserPayments(
        mockRequest,
        'user',
        1,
        12,
      );

      expect(result).toEqual(mockUserPayments);
      expect(service.getUserPayments).toHaveBeenCalledWith(
        mockUserId,
        'user',
        1,
        12,
      );
    });

    it('should handle default pagination parameters', async () => {
      service.getUserPayments.mockResolvedValue(mockUserPayments);

      const result = await controller.getUserPayments(mockRequest, 'user');

      expect(result).toEqual(mockUserPayments);
      expect(service.getUserPayments).toHaveBeenCalledWith(
        mockUserId,
        'user',
        1,
        12,
      );
    });

    it('should handle request without user', async () => {
      const requestWithoutUser = {};
      service.getUserPayments.mockResolvedValue(mockUserPayments);

      const result = await controller.getUserPayments(
        requestWithoutUser as any,
        'user',
      );

      expect(result).toEqual(mockUserPayments);
      expect(service.getUserPayments).toHaveBeenCalledWith(
        undefined,
        'user',
        1,
        12,
      );
    });
  });

  describe('GET /payments/:id/receipt', () => {
    it('should get receipt successfully', async () => {
      const mockReceipt = { id: 'receipt-123', status: 'succeeded' };
      service.getReceipt.mockResolvedValue(mockReceipt);

      const result = await controller.getReceipt(
        mockPaymentId,
        mockRequest,
        'user',
      );

      expect(result).toEqual(mockReceipt);
      expect(service.getReceipt).toHaveBeenCalledWith(
        mockPaymentId,
        mockUserId,
        'user',
      );
    });

    it('should propagate NotFoundException from service', async () => {
      service.getReceipt.mockRejectedValue(new NotFoundException());

      await expect(
        controller.getReceipt(mockPaymentId, mockRequest, 'user'),
      ).rejects.toThrow(NotFoundException);
    });
  });

  describe('GET /payments/:id/coworking', () => {
    it('should get coworking by payment successfully', async () => {
      service.getCoworkingByPayment.mockResolvedValue(mockCoworkingId);

      const result = await controller.getCoworkingByPayment(
        mockPaymentId,
        mockRequest,
        'user',
      );

      expect(result).toBe(mockCoworkingId);
      expect(service.getCoworkingByPayment).toHaveBeenCalledWith(
        mockPaymentId,
        mockUserId,
        'user',
      );
    });

    it('should propagate NotFoundException from service', async () => {
      service.getCoworkingByPayment.mockRejectedValue(new NotFoundException());

      await expect(
        controller.getCoworkingByPayment(mockPaymentId, mockRequest, 'user'),
      ).rejects.toThrow(NotFoundException);
    });
  });

  describe('POST /payments/:id', () => {
    const createDto: CreatePaymentDto = {
      timeStart: new Date('2024-01-01T10:00:00'),
      timeEnd: new Date('2024-01-01T12:00:00'),
      dateOfRent: new Date('2024-01-01T12:00:00'),
    };

    it('should create payment successfully', async () => {
      const mockPaymentResponse = {
        confirmationUrl: 'https://example.com/confirm',
        paymentId: mockPaymentId,
      };
      service.createPayment.mockResolvedValue(mockPaymentResponse);

      const result = await controller.createPayment(
        createDto,
        mockRequest,
        mockCoworkingId,
        'user',
      );

      expect(result).toEqual(mockPaymentResponse);
      expect(service.createPayment).toHaveBeenCalledWith(
        mockUserId,
        createDto,
        mockCoworkingId,
        'user',
      );
    });

    it('should propagate NotFoundException from service', async () => {
      service.createPayment.mockRejectedValue(new NotFoundException());

      await expect(
        controller.createPayment(
          createDto,
          mockRequest,
          mockCoworkingId,
          'user',
        ),
      ).rejects.toThrow(NotFoundException);
    });

    it('should propagate ForbiddenException from service', async () => {
      service.createPayment.mockRejectedValue(new ForbiddenException());

      await expect(
        controller.createPayment(
          createDto,
          mockRequest,
          mockCoworkingId,
          'user',
        ),
      ).rejects.toThrow(ForbiddenException);
    });
  });

  describe('POST /payments/webhook/receive', () => {
    it('should handle webhook successfully', async () => {
      const webhookData = {
        event: 'payment.succeeded',
        object: { id: 'test' },
      };
      service.handleWebhook.mockResolvedValue(undefined);

      const result = await controller.handleWebhook(webhookData, 'system');

      expect(result).toBeUndefined();
      expect(service.handleWebhook).toHaveBeenCalledWith(webhookData, 'system');
    });
  });

  describe('PATCH /payments/:id/cancel', () => {
    it('should cancel payment successfully', async () => {
      const successResponse = { message: 'Payment canceled' };
      service.cancelPayment.mockResolvedValue(successResponse);

      const result = await controller.cancelPayment(
        mockRequest,
        mockPaymentId,
        'user',
      );

      expect(result).toEqual(successResponse);
      expect(service.cancelPayment).toHaveBeenCalledWith(
        mockUserId,
        mockPaymentId,
        'user',
      );
    });

    it('should propagate NotFoundException from service', async () => {
      service.cancelPayment.mockRejectedValue(new NotFoundException());

      await expect(
        controller.cancelPayment(mockRequest, mockPaymentId, 'user'),
      ).rejects.toThrow(NotFoundException);
    });

    it('should propagate BadRequestException from service', async () => {
      service.cancelPayment.mockRejectedValue(new BadRequestException());

      await expect(
        controller.cancelPayment(mockRequest, mockPaymentId, 'user'),
      ).rejects.toThrow(BadRequestException);
    });
  });

  describe('GET /payments/availability/:id', () => {
    const startDate = '2024-01-01T10:00:00';
    const endDate = '2024-01-01T12:00:00';

    it('should check availability successfully', async () => {
      const availabilityResult = {
        availableSlots: [{ startHour: 10, endHour: 12 }],
        workHours: { open: 9, close: 18 },
      };
      service.checkAvailability.mockResolvedValue(availabilityResult);

      const result = await controller.checkAvailability(
        mockCoworkingId,
        startDate,
        endDate,
        'user',
      );

      expect(result).toEqual(availabilityResult);
      expect(service.checkAvailability).toHaveBeenCalledWith(
        mockCoworkingId,
        new Date(startDate),
        new Date(endDate),
        'user',
      );
    });

    it('should propagate NotFoundException from service', async () => {
      service.checkAvailability.mockRejectedValue(new NotFoundException());

      await expect(
        controller.checkAvailability(
          mockCoworkingId,
          startDate,
          endDate,
          'user',
        ),
      ).rejects.toThrow(NotFoundException);
    });
  });

  describe('GET /payments/availability-dates/:id', () => {
    const startDate = '2024-01-01';
    const endDate = '2024-01-07';

    it('should get available dates successfully', async () => {
      const availableDates = [
        {
          date: '2024-01-01',
          hasSlots: true,
          availableSlots: [],
          isToday: false,
        },
      ];
      service.getAvailableDates.mockResolvedValue(availableDates);

      const result = await controller.getAvailableDates(
        mockCoworkingId,
        startDate,
        endDate,
        'user',
      );

      expect(result).toEqual(availableDates);
      expect(service.getAvailableDates).toHaveBeenCalledWith(
        mockCoworkingId,
        new Date(startDate),
        new Date(endDate),
        'user',
      );
    });

    it('should propagate NotFoundException from service', async () => {
      service.getAvailableDates.mockRejectedValue(new NotFoundException());

      await expect(
        controller.getAvailableDates(
          mockCoworkingId,
          startDate,
          endDate,
          'user',
        ),
      ).rejects.toThrow(NotFoundException);
    });
  });

  describe('Edge cases', () => {
    it('should handle invalid date strings in query parameters', async () => {
      const availabilityResult = {
        availableSlots: [],
        workHours: { open: 9, close: 18 },
      };
      service.checkAvailability.mockResolvedValue(availabilityResult);

      const result = await controller.checkAvailability(
        mockCoworkingId,
        'invalid-date',
        'invalid-date',
        'user',
      );

      expect(result).toEqual(availabilityResult);
      expect(service.checkAvailability).toHaveBeenCalledWith(
        mockCoworkingId,
        new Date('invalid-date'),
        new Date('invalid-date'),
        'user',
      );
    });

    it('should handle invalid pagination parameters', async () => {
      service.getUserPayments.mockResolvedValue(mockUserPayments);

      const result = await controller.getUserPayments(
        mockRequest,
        'user',
        'invalid' as any,
        'invalid' as any,
      );

      expect(result).toEqual(mockUserPayments);
      expect(service.getUserPayments).toHaveBeenCalledWith(
        mockUserId,
        'user',
        NaN,
        NaN,
      );
    });
  });
});
