import { Test, TestingModule } from '@nestjs/testing';
import { TokenService } from '../../../src/auth/tokens/token.service';
import { PrismaService } from '../../../src/prisma.service';
import { InternalServerErrorException } from '@nestjs/common';
import * as jwt from 'jsonwebtoken';
import { UAParser } from 'ua-parser-js';

jest.mock('jsonwebtoken');
jest.mock('ua-parser-js');

const mockPrismaService = {
  authToken: {
    findFirst: jest.fn(),
    update: jest.fn(),
    create: jest.fn(),
    delete: jest.fn(),
  },
};

describe('TokenService', () => {
  let service: TokenService;
  let prismaService: jest.Mocked<typeof mockPrismaService>;

  const mockUserId = 'user-123';
  const mockRefreshToken = 'refresh-token-123';
  const mockAccessToken = 'access-token-123';

  const mockTokenData = {
    id: 'token-id-123',
    userId: mockUserId,
    refreshToken: mockRefreshToken,
    deviceInfo: 'desktop (Windows 10)',
    userAgent: 'Chrome 120.0',
    ipAddress: '127.0.0.1',
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  const mockUserAgent =
    'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/120.0.0.0 Safari/537.36';

  beforeEach(async () => {
    jest.clearAllMocks();

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        TokenService,
        {
          provide: PrismaService,
          useValue: mockPrismaService,
        },
      ],
    }).compile();

    service = module.get<TokenService>(TokenService);
    prismaService = module.get(PrismaService);

    process.env.JWT_ACCESS_SECRET_KEY = 'access-secret';
    process.env.JWT_REFRESH_SECRET_KEY = 'refresh-secret';
  });

  afterEach(() => {
    delete process.env.JWT_ACCESS_SECRET_KEY;
    delete process.env.JWT_REFRESH_SECRET_KEY;
  });

  describe('generateTokens', () => {
    const payload = { id: mockUserId, email: 'test@example.com' };

    it('should generate tokens successfully', async () => {
      (jwt.sign as jest.Mock)
        .mockReturnValueOnce(mockAccessToken)
        .mockReturnValueOnce(mockRefreshToken);

      const result = await service.generateTokens(payload);

      expect(result).toEqual({
        accessToken: mockAccessToken,
        refreshToken: mockRefreshToken,
      });
      expect(jwt.sign).toHaveBeenCalledWith(payload, 'access-secret', {
        expiresIn: '1d',
      });
      expect(jwt.sign).toHaveBeenCalledWith(payload, 'refresh-secret', {
        expiresIn: '30d',
      });
    });

    it('should throw InternalServerErrorException when access secret is missing', async () => {
      delete process.env.JWT_ACCESS_SECRET_KEY;

      await expect(service.generateTokens(payload)).rejects.toThrow(
        InternalServerErrorException,
      );
    });

    it('should throw InternalServerErrorException when refresh secret is missing', async () => {
      delete process.env.JWT_REFRESH_SECRET_KEY;

      await expect(service.generateTokens(payload)).rejects.toThrow(
        InternalServerErrorException,
      );
    });
  });

  describe('validateAccessToken', () => {
    it('should validate access token successfully', async () => {
      const userData = { id: mockUserId, email: 'test@example.com' };
      (jwt.verify as jest.Mock).mockReturnValue(userData);

      const result = await service.validateAccessToken(mockAccessToken);

      expect(result).toEqual(userData);
      expect(jwt.verify).toHaveBeenCalledWith(mockAccessToken, 'access-secret');
    });

    it('should throw InternalServerErrorException when access secret is missing', async () => {
      delete process.env.JWT_ACCESS_SECRET_KEY;

      await expect(
        service.validateAccessToken(mockAccessToken),
      ).rejects.toThrow(InternalServerErrorException);
    });
  });

  describe('validateRefreshToken', () => {
    it('should validate refresh token successfully', async () => {
      const userData = { id: mockUserId, email: 'test@example.com' };
      (jwt.verify as jest.Mock).mockReturnValue(userData);

      const result = await service.validateRefreshToken(mockRefreshToken);

      expect(result).toEqual(userData);
      expect(jwt.verify).toHaveBeenCalledWith(
        mockRefreshToken,
        'refresh-secret',
      );
    });

    it('should throw InternalServerErrorException when refresh secret is missing', async () => {
      delete process.env.JWT_REFRESH_SECRET_KEY;

      await expect(
        service.validateRefreshToken(mockRefreshToken),
      ).rejects.toThrow(InternalServerErrorException);
    });
  });

  describe('saveToken', () => {
    const mockRequest = {
      headers: {
        'user-agent': mockUserAgent,
        'x-forwarded-for': '192.168.1.1, 127.0.0.1',
      },
      socket: { remoteAddress: '127.0.0.1' },
    } as any;

    it('should create new token when none exists', async () => {
      const parserInstance = {
        getResult: jest.fn().mockReturnValue({
          device: { type: 'desktop' },
          os: { name: 'Windows', version: '10' },
          browser: { name: 'Chrome', version: '120.0' },
        }),
      };
      (UAParser as unknown as jest.Mock).mockImplementation(
        () => parserInstance,
      );

      prismaService.authToken.findFirst.mockResolvedValue(null);
      prismaService.authToken.create.mockResolvedValue(mockTokenData);

      const result = await service.saveToken(
        mockUserId,
        mockRefreshToken,
        mockRequest,
      );

      expect(result).toEqual(mockTokenData);
      expect(prismaService.authToken.findFirst).toHaveBeenCalledWith({
        where: { userId: mockUserId, ipAddress: '192.168.1.1' },
      });
      expect(prismaService.authToken.create).toHaveBeenCalledWith({
        data: {
          userId: mockUserId,
          refreshToken: mockRefreshToken,
          deviceInfo: 'desktop (Windows 10)',
          userAgent: 'Chrome 120.0',
          ipAddress: '192.168.1.1',
        },
      });
    });

    it('should update existing token', async () => {
      prismaService.authToken.findFirst.mockResolvedValue(mockTokenData);
      prismaService.authToken.update.mockResolvedValue({
        ...mockTokenData,
        refreshToken: 'new-refresh-token',
      });

      const result = await service.saveToken(
        mockUserId,
        'new-refresh-token',
        mockRequest,
      );

      expect(result).toEqual('new-refresh-token');
      expect(prismaService.authToken.update).toHaveBeenCalledWith({
        where: { id: mockTokenData.id },
        data: { refreshToken: 'new-refresh-token' },
      });
    });

    it('should use socket remoteAddress when x-forwarded-for is not available', async () => {
      const requestWithoutForwardedFor = {
        headers: { 'user-agent': mockUserAgent },
        socket: { remoteAddress: '127.0.0.1' },
      } as any;

      prismaService.authToken.findFirst.mockResolvedValue(null);
      prismaService.authToken.create.mockResolvedValue(mockTokenData);

      await service.saveToken(
        mockUserId,
        mockRefreshToken,
        requestWithoutForwardedFor,
      );

      expect(prismaService.authToken.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            ipAddress: '127.0.0.1',
          }),
        }),
      );
    });

    it('should handle unknown user agent', async () => {
      const requestWithUnknownUA = {
        headers: {},
        socket: { remoteAddress: '127.0.0.1' },
      } as any;

      const parserInstance = {
        getResult: jest.fn().mockReturnValue({
          device: { type: undefined },
          os: { name: undefined, version: undefined },
          browser: { name: undefined, version: undefined },
        }),
      };
      (UAParser as unknown as jest.Mock).mockImplementation(
        () => parserInstance,
      );

      prismaService.authToken.findFirst.mockResolvedValue(null);
      prismaService.authToken.create.mockResolvedValue(mockTokenData);

      await service.saveToken(
        mockUserId,
        mockRefreshToken,
        requestWithUnknownUA,
      );

      expect(prismaService.authToken.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            deviceInfo: 'desktop (unknown )',
            userAgent: 'unknown ',
          }),
        }),
      );
    });
  });

  describe('removeToken', () => {
    it('should remove token successfully', async () => {
      prismaService.authToken.delete.mockResolvedValue(mockTokenData);

      const result = await service.removeToken(mockRefreshToken);

      expect(result).toEqual(mockTokenData);
      expect(prismaService.authToken.delete).toHaveBeenCalledWith({
        where: { refreshToken: mockRefreshToken },
      });
    });
  });

  describe('findToken', () => {
    it('should find token successfully', async () => {
      prismaService.authToken.findFirst.mockResolvedValue(mockTokenData);

      const result = await service.findToken(mockRefreshToken);

      expect(result).toEqual(mockTokenData);
      expect(prismaService.authToken.findFirst).toHaveBeenCalledWith({
        where: { refreshToken: mockRefreshToken },
      });
    });

    it('should return null when token not found', async () => {
      prismaService.authToken.findFirst.mockResolvedValue(null);

      const result = await service.findToken('non-existent-token');

      expect(result).toBeNull();
    });
  });
});
