import { Test, TestingModule } from '@nestjs/testing';
import { QrCodeController } from '../../../src/qr-codes/qr-code.controller';
import { QrCodeService } from '../../../src/qr-codes/qr-code.service';
import {
  ForbiddenException,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { PinoLogger } from 'nestjs-pino';

const mockQrCodeService = {
  getQRCode: jest.fn(),
  validateQRCode: jest.fn(),
  validateAccessCode: jest.fn(),
};

const mockPinoLogger: Partial<PinoLogger> = {
  info: jest.fn(),
  error: jest.fn(),
  debug: jest.fn(),
  warn: jest.fn(),
  setContext: jest.fn(),
};

describe('QrCodeController', () => {
  let controller: QrCodeController;
  let service: typeof mockQrCodeService;
  let logger: typeof mockPinoLogger;

  const mockUserId = 'user-123';
  const mockPaymentId = 'payment-123';

  const mockRequest = {
    user: {
      id: mockUserId,
    },
  };

  const mockQRCodeResponse = {
    signedData: 'qr-code-data',
    accessCode: '123456',
  };

  const mockValidationResponse = {
    valid: true,
    rental: {
      coworkingName: 'Test Coworking',
      timeStart: new Date('2024-01-01T10:00:00'),
      timeEnd: new Date('2024-01-01T12:00:00'),
      userName: 'Test User',
    },
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [QrCodeController],
      providers: [
        {
          provide: QrCodeService,
          useValue: mockQrCodeService,
        },
        {
          provide: PinoLogger,
          useValue: mockPinoLogger,
        },
      ],
    }).compile();

    controller = module.get<QrCodeController>(QrCodeController);
    service = module.get(QrCodeService);
    logger = module.get(PinoLogger);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('GET /qr-code/:id', () => {
    it('should get QR code successfully', async () => {
      service.getQRCode.mockResolvedValue(mockQRCodeResponse);

      const result = await controller.getQRCode(
        mockPaymentId,
        mockRequest,
        'user',
      );

      expect(result).toEqual(mockQRCodeResponse);
      expect(service.getQRCode).toHaveBeenCalledWith(
        mockPaymentId,
        mockUserId,
        'user',
      );
    });

    it('should propagate NotFoundException from service', async () => {
      service.getQRCode.mockRejectedValue(new NotFoundException());

      await expect(
        controller.getQRCode(mockPaymentId, mockRequest, 'user'),
      ).rejects.toThrow(NotFoundException);
    });

    it('should propagate ForbiddenException from service', async () => {
      service.getQRCode.mockRejectedValue(new ForbiddenException());

      await expect(
        controller.getQRCode(mockPaymentId, mockRequest, 'user'),
      ).rejects.toThrow(ForbiddenException);
    });

    it('should handle request without user', async () => {
      const requestWithoutUser = {};
      service.getQRCode.mockResolvedValue(mockQRCodeResponse);

      const result = await controller.getQRCode(
        mockPaymentId,
        requestWithoutUser as any,
        'user',
      );

      expect(result).toEqual(mockQRCodeResponse);
      expect(service.getQRCode).toHaveBeenCalledWith(
        mockPaymentId,
        undefined,
        'user',
      );
    });
  });

  describe('POST /qr-code/validate-qr', () => {
    it('should validate QR code successfully', async () => {
      service.validateQRCode.mockResolvedValue(mockValidationResponse);

      const result = await controller.validateQRCode(
        { signedData: 'qr-code-data' },
        'user',
      );

      expect(result).toEqual(mockValidationResponse);
      expect(service.validateQRCode).toHaveBeenCalledWith(
        'qr-code-data',
        'user',
      );
    });

    it('should propagate UnauthorizedException from service', async () => {
      service.validateQRCode.mockRejectedValue(new UnauthorizedException());

      await expect(
        controller.validateQRCode({ signedData: 'invalid-data' }, 'user'),
      ).rejects.toThrow(UnauthorizedException);
    });

    it('should propagate ForbiddenException from service', async () => {
      service.validateQRCode.mockRejectedValue(new ForbiddenException());

      await expect(
        controller.validateQRCode({ signedData: 'invalid-data' }, 'user'),
      ).rejects.toThrow(ForbiddenException);
    });

    it('should propagate NotFoundException from service', async () => {
      service.validateQRCode.mockRejectedValue(new NotFoundException());

      await expect(
        controller.validateQRCode({ signedData: 'invalid-data' }, 'user'),
      ).rejects.toThrow(NotFoundException);
    });
  });

  describe('POST /qr-code/validate-code', () => {
    it('should validate access code successfully', async () => {
      service.validateAccessCode.mockResolvedValue(mockValidationResponse);

      const result = await controller.validateAccessCode(
        { accessCode: '123456' },
        'user',
      );

      expect(result).toEqual(mockValidationResponse);
      expect(service.validateAccessCode).toHaveBeenCalledWith('123456', 'user');
    });

    it('should propagate UnauthorizedException from service', async () => {
      service.validateAccessCode.mockRejectedValue(new UnauthorizedException());

      await expect(
        controller.validateAccessCode({ accessCode: 'wrong-code' }, 'user'),
      ).rejects.toThrow(UnauthorizedException);
    });
  });

  describe('Edge cases', () => {
    it('should handle empty request body', async () => {
      service.validateQRCode.mockResolvedValue(mockValidationResponse);

      const result = await controller.validateQRCode(
        { signedData: '' },
        'user',
      );

      expect(result).toEqual(mockValidationResponse);
      expect(service.validateQRCode).toHaveBeenCalledWith('', 'user');
    });

    it('should handle missing access code in request body', async () => {
      service.validateAccessCode.mockResolvedValue(mockValidationResponse);

      const result = await controller.validateAccessCode(
        { accessCode: '' },
        'user',
      );

      expect(result).toEqual(mockValidationResponse);
      expect(service.validateAccessCode).toHaveBeenCalledWith('', 'user');
    });
  });
});
