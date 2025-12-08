import { Test, TestingModule } from '@nestjs/testing';
import { QrCodeService } from '../../../src/qr-codes/qr-code.service';
import { PaymentRepository } from '../../../src/payments/payment.repository';
import {
  ForbiddenException,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { PinoLogger } from 'nestjs-pino';
import { MetricsService } from '../../../src/metrics/metrics.service';
import * as crypto from 'crypto';

const mockPaymentRepository = {
  findPaymentWithDetails: jest.fn(),
  findRentalWithDetails: jest.fn(),
  findActiveRentalsWithDetails: jest.fn(),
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

describe('QrCodeService', () => {
  let service: QrCodeService;
  let paymentRepository: jest.Mocked<typeof mockPaymentRepository>;
  let metricsService: jest.Mocked<typeof mockMetricsService>;
  let logger: jest.Mocked<typeof mockPinoLogger>;

  const mockUserId = 'user-123';
  const mockPaymentId = 'payment-123';
  const mockRentalId = 1;
  const mockCoworkingId = 1;

  const mockPayment = {
    id: 1,
    paymentId: mockPaymentId,
    paymentStatus: 'succeeded',
    qrCodeData: 'qr-code-data',
    accessCode: '123456',
    RentalRecord: {
      id: mockRentalId,
      userId: mockUserId,
      coworkingId: mockCoworkingId,
      time_start: new Date('2024-01-01T10:00:00'),
      time_end: new Date('2024-01-01T12:00:00'),
      status: 'completed',
      User: { name: 'Test User' },
      Coworking: { name: 'Test Coworking' },
    },
  };

  const mockRental = {
    id: mockRentalId,
    status: 'completed',
    time_start: new Date('2024-01-01T10:00:00'),
    time_end: new Date('2024-01-01T12:00:00'),
    User: { name: 'Test User' },
    Coworking: { name: 'Test Coworking' },
    Payment: { paymentId: mockPaymentId },
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        QrCodeService,
        {
          provide: PaymentRepository,
          useValue: mockPaymentRepository,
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

    service = module.get<QrCodeService>(QrCodeService);
    paymentRepository = module.get(PaymentRepository);
    metricsService = module.get(MetricsService);
    logger = module.get(PinoLogger);

    jest.spyOn(crypto, 'createHmac').mockReturnValue({
      update: jest.fn().mockReturnThis(),
      digest: jest.fn().mockReturnValue('mocked-hash'),
    } as any);
  });

  afterEach(() => {
    jest.clearAllMocks();
    jest.restoreAllMocks();
  });

  describe('getQRCode', () => {
    it('should get QR code successfully', async () => {
      paymentRepository.findPaymentWithDetails.mockResolvedValue(mockPayment);

      const result = await service.getQRCode(mockPaymentId, mockUserId, 'user');

      expect(result).toEqual({
        signedData: mockPayment.qrCodeData,
        accessCode: mockPayment.accessCode,
      });
      expect(paymentRepository.findPaymentWithDetails).toHaveBeenCalledWith(
        mockPaymentId,
        mockUserId,
      );
    });

    it('should throw NotFoundException when payment not found', async () => {
      paymentRepository.findPaymentWithDetails.mockResolvedValue(null);

      await expect(
        service.getQRCode(mockPaymentId, mockUserId, 'user'),
      ).rejects.toThrow(NotFoundException);
    });

    it('should throw ForbiddenException when payment status is not succeeded', async () => {
      paymentRepository.findPaymentWithDetails.mockResolvedValue({
        ...mockPayment,
        paymentStatus: 'pending',
      });

      await expect(
        service.getQRCode(mockPaymentId, mockUserId, 'user'),
      ).rejects.toThrow(ForbiddenException);
    });

    it('should throw NotFoundException when QR code not generated yet', async () => {
      paymentRepository.findPaymentWithDetails.mockResolvedValue({
        ...mockPayment,
        qrCodeData: null,
        accessCode: null,
      });

      await expect(
        service.getQRCode(mockPaymentId, mockUserId, 'user'),
      ).rejects.toThrow(NotFoundException);
    });
  });

  describe('validateQRCode', () => {
    it('should validate QR code successfully', async () => {
      const mockSignedData = JSON.stringify({
        rentalRecordId: mockRentalId,
        signature: 'mocked-hash',
      });

      jest.spyOn(JSON, 'parse').mockReturnValue({
        rentalRecordId: mockRentalId,
        signature: 'mocked-hash',
      });
      paymentRepository.findRentalWithDetails.mockResolvedValue(mockRental);

      const result = await service.validateQRCode(mockSignedData, 'user');

      expect(result).toEqual({
        valid: true,
        rental: {
          coworkingName: mockRental.Coworking.name,
          timeStart: mockRental.time_start,
          timeEnd: mockRental.time_end,
          userName: mockRental.User.name,
        },
      });
      expect(paymentRepository.findRentalWithDetails).toHaveBeenCalledWith(
        mockRentalId,
      );
    });

    it('should throw UnauthorizedException when signature is invalid', async () => {
      const mockSignedData = JSON.stringify({
        rentalRecordId: mockRentalId,
        signature: 'invalid-hash',
      });

      jest.spyOn(JSON, 'parse').mockReturnValue({
        rentalRecordId: mockRentalId,
        signature: 'invalid-hash',
      });

      const mockCreateHmac = {
        update: jest.fn().mockReturnThis(),
        digest: jest.fn().mockReturnValue('correct-hash'),
      };
      jest.spyOn(crypto, 'createHmac').mockReturnValue(mockCreateHmac as any);

      await expect(
        service.validateQRCode(mockSignedData, 'user'),
      ).rejects.toThrow(UnauthorizedException);
    });

    it('should throw ForbiddenException when rental is not active', async () => {
      const mockSignedData = JSON.stringify({
        rentalRecordId: mockRentalId,
        signature: 'mocked-hash',
      });

      jest.spyOn(JSON, 'parse').mockReturnValue({
        rentalRecordId: mockRentalId,
        signature: 'mocked-hash',
      });
      paymentRepository.findRentalWithDetails.mockResolvedValue({
        ...mockRental,
        status: 'canceled',
      });

      await expect(
        service.validateQRCode(mockSignedData, 'user'),
      ).rejects.toThrow(ForbiddenException);
    });

    it('should throw ForbiddenException when rental time is not valid', async () => {
      const mockSignedData = JSON.stringify({
        rentalRecordId: mockRentalId,
        signature: 'mocked-hash',
      });

      jest.spyOn(JSON, 'parse').mockReturnValue({
        rentalRecordId: mockRentalId,
        signature: 'mocked-hash',
      });
      paymentRepository.findRentalWithDetails.mockResolvedValue({
        ...mockRental,
        time_start: new Date('2024-01-02T10:00:00'),
        time_end: new Date('2024-01-02T12:00:00'),
      });

      await expect(
        service.validateQRCode(mockSignedData, 'user'),
      ).rejects.toThrow(ForbiddenException);
    });

    it('should throw NotFoundException when JSON parsing fails', async () => {
      jest.spyOn(JSON, 'parse').mockImplementation(() => {
        throw new Error('Invalid JSON');
      });

      await expect(
        service.validateQRCode('invalid-json', 'user'),
      ).rejects.toThrow(NotFoundException);
    });
  });

  describe('validateAccessCode', () => {
    it('should validate access code successfully', async () => {
      const mockAccessCode = '123456';
      paymentRepository.findActiveRentalsWithDetails.mockResolvedValue([
        mockRental,
      ]);

      jest
        .spyOn(service as any, 'generateAccessCode')
        .mockReturnValue(mockAccessCode);

      const result = await service.validateAccessCode(mockAccessCode, 'user');

      expect(result).toEqual({
        valid: true,
        rental: {
          coworkingName: mockRental.Coworking.name,
          timeStart: mockRental.time_start,
          timeEnd: mockRental.time_end,
          userName: mockRental.User.name,
          paymentId: mockRental.Payment.paymentId,
        },
      });
      expect(paymentRepository.findActiveRentalsWithDetails).toHaveBeenCalled();
    });

    it('should throw UnauthorizedException when access code not found', async () => {
      const mockAccessCode = 'wrong-code';
      paymentRepository.findActiveRentalsWithDetails.mockResolvedValue([
        mockRental,
      ]);

      jest
        .spyOn(service as any, 'generateAccessCode')
        .mockReturnValue('different-code');

      await expect(
        service.validateAccessCode(mockAccessCode, 'user'),
      ).rejects.toThrow(UnauthorizedException);
    });

    it('should handle empty active rentals list', async () => {
      const mockAccessCode = '123456';
      paymentRepository.findActiveRentalsWithDetails.mockResolvedValue([]);

      await expect(
        service.validateAccessCode(mockAccessCode, 'user'),
      ).rejects.toThrow(UnauthorizedException);
    });
  });

  describe('generateAccessCode', () => {
    it('should generate access code', () => {
      const paymentId = 'test-payment';
      const rentalRecordId = 1;
      const timeStart = new Date('2024-01-01T10:00:00');
      const timeEnd = new Date('2024-01-01T12:00:00');

      const result = service.generateAccessCode(
        paymentId,
        rentalRecordId,
        timeStart,
        timeEnd,
      );

      expect(typeof result).toBe('string');
      expect(result).toHaveLength(6);
    });
  });

  describe('generateQRCodeData', () => {
    it('should generate QR code data', () => {
      const paymentId = 'test-payment';
      const rentalRecordId = 1;
      const coworkingId = 1;
      const userId = 'user-123';
      const accessCode = '123456';
      const timeStart = new Date('2024-01-01T10:00:00');
      const timeEnd = new Date('2024-01-01T12:00:00');

      const result = service.generateQRCodeData(
        paymentId,
        rentalRecordId,
        coworkingId,
        userId,
        accessCode,
        timeStart,
        timeEnd,
      );

      expect(typeof result).toBe('string');
      const parsed = JSON.parse(result);
      expect(parsed).toHaveProperty('paymentId', paymentId);
      expect(parsed).toHaveProperty('rentalRecordId', rentalRecordId);
      expect(parsed).toHaveProperty('signature');
    });
  });

  describe('Edge cases', () => {
    it('should handle missing QR_CODE_SECRET environment variable', () => {
      const originalSecret = process.env.QR_CODE_SECRET;
      delete process.env.QR_CODE_SECRET;

      const paymentId = 'test-payment';
      const rentalRecordId = 1;
      const timeStart = new Date('2024-01-01T10:00:00');
      const timeEnd = new Date('2024-01-01T12:00:00');

      const result = service.generateAccessCode(
        paymentId,
        rentalRecordId,
        timeStart,
        timeEnd,
      );

      expect(result).toBeDefined();

      if (originalSecret) {
        process.env.QR_CODE_SECRET = originalSecret;
      }
    });
  });
});
