import { Test, TestingModule } from '@nestjs/testing';
import { AuthService } from '../../../src/auth/auth.service';
import { EmailService } from '../../../src/email/email.service';
import { TokenService } from '../../../src/auth/tokens/token.service';
import { UserRepository } from '../../../src/repositories/user.repository';
import {
  BadRequestException,
  ConflictException,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { CreateUserDto, LoginUserDto } from '../../../src/dto/users.dto';
import { PinoLogger } from 'nestjs-pino';
import { MetricsService } from '../../../src/metrics/metrics.service';
import * as bcrypt from 'bcrypt';
import * as uuid from 'uuid';
import { UserPayloadDto } from '../../../src/dto/users.dto';

jest.mock('bcrypt');
jest.mock('uuid');

const mockEmailService = {
  sendActivationLink: jest.fn(),
};

const mockTokenService = {
  generateTokens: jest.fn(),
  saveToken: jest.fn(),
  removeToken: jest.fn(),
  validateRefreshToken: jest.fn(),
  findToken: jest.fn(),
};

const mockUserRepository = {
  getUserByEmail: jest.fn(),
  createUser: jest.fn(),
  getUserByActivationLink: jest.fn(),
  updateActivationLink: jest.fn(),
  getUserById: jest.fn(),
  submitPassword: jest.fn(),
  getUserByGoogleId: jest.fn(),
  updateUser: jest.fn(),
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

describe('AuthService', () => {
  let service: AuthService;
  let emailService: jest.Mocked<typeof mockEmailService>;
  let tokenService: jest.Mocked<typeof mockTokenService>;
  let userRepository: jest.Mocked<typeof mockUserRepository>;
  let metricsService: jest.Mocked<typeof mockMetricsService>;
  let logger: jest.Mocked<typeof mockPinoLogger>;

  const mockUserId = 'user-123';
  const mockActivationLink = 'activation-link-123';
  const mockUser = {
    id: mockUserId,
    email: 'test@example.com',
    password: 'hashedPassword123',
    activationLink: mockActivationLink,
    isActivated: false,
    googleId: null,
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  const mockUserDto = new UserPayloadDto({
    ...mockUser,
    role: 'user',
  });

  const mockTokens = {
    accessToken: 'access-token-123',
    refreshToken: 'refresh-token-123',
  };

  const mockRequest = {
    headers: {},
    socket: { remoteAddress: '127.0.0.1' },
  } as any;

  beforeEach(async () => {
    jest.clearAllMocks();

    // Настраиваем мок для uuid.v4
    (uuid.v4 as jest.Mock).mockReturnValue('mocked-uuid-123');

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AuthService,
        {
          provide: EmailService,
          useValue: mockEmailService,
        },
        {
          provide: TokenService,
          useValue: mockTokenService,
        },
        {
          provide: UserRepository,
          useValue: mockUserRepository,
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

    service = module.get<AuthService>(AuthService);
    emailService = module.get(EmailService);
    tokenService = module.get(TokenService);
    userRepository = module.get(UserRepository);
    metricsService = module.get(MetricsService);
    logger = module.get(PinoLogger);
  });

  describe('registration', () => {
    const createDto: CreateUserDto = {
      email: 'new@example.com',
      password: 'password123',
    };

    it('should register user successfully', async () => {
      userRepository.getUserByEmail.mockResolvedValue(null);
      (bcrypt.hash as jest.Mock).mockResolvedValue('hashedPassword');
      userRepository.createUser.mockResolvedValue({
        ...mockUser,
        email: createDto.email,
      });
      tokenService.generateTokens.mockResolvedValue(mockTokens);
      tokenService.saveToken.mockResolvedValue({} as any);

      emailService.sendActivationLink.mockResolvedValue(undefined);

      const result = await service.registration(
          createDto,
          mockRequest,
          'anonymous',
      );

      expect(result).toEqual({
        ...mockTokens,
        user: expect.any(UserPayloadDto),
      });
      expect(userRepository.getUserByEmail).toHaveBeenCalledWith(createDto.email);
      expect(bcrypt.hash).toHaveBeenCalledWith(createDto.password, 3);
      expect(userRepository.createUser).toHaveBeenCalledWith(
          createDto.email,
          'hashedPassword',
          'mocked-uuid-123',
      );
      expect(emailService.sendActivationLink).toHaveBeenCalled();
      expect(tokenService.generateTokens).toHaveBeenCalled();
      expect(tokenService.saveToken).toHaveBeenCalledWith(
          expect.any(String),
          mockTokens.refreshToken,
          mockRequest,
      );
    });


    it('should throw ConflictException when user already exists', async () => {
      userRepository.getUserByEmail.mockResolvedValue(mockUser);

      await expect(
          service.registration(createDto, mockRequest, 'anonymous'),
      ).rejects.toThrow(ConflictException);
    });

    it('should handle email sending error gracefully', async () => {
      userRepository.getUserByEmail.mockResolvedValue(null);
      (bcrypt.hash as jest.Mock).mockResolvedValue('hashedPassword');
      userRepository.createUser.mockResolvedValue(mockUser);
      emailService.sendActivationLink.mockRejectedValue(
          new Error('Email error'),
      );
      tokenService.generateTokens.mockResolvedValue(mockTokens);
      tokenService.saveToken.mockResolvedValue({} as any);

      const result = await service.registration(
          createDto,
          mockRequest,
          'anonymous',
      );

      expect(result).toBeDefined();
      expect(emailService.sendActivationLink).toHaveBeenCalled();
    });
  });

  describe('activateEmail', () => {
    it('should activate email successfully', async () => {
      userRepository.getUserByActivationLink.mockResolvedValue(mockUser);
      userRepository.updateActivationLink.mockResolvedValue({} as any);

      await service.activateEmail(mockActivationLink, 'anonymous');

      expect(userRepository.getUserByActivationLink).toHaveBeenCalledWith(
          mockActivationLink,
      );
      expect(userRepository.updateActivationLink).toHaveBeenCalledWith(
          mockActivationLink,
      );
    });

    it('should throw BadRequestException when activation link is invalid', async () => {
      userRepository.getUserByActivationLink.mockResolvedValue(null);

      await expect(
          service.activateEmail('invalid-link', 'anonymous'),
      ).rejects.toThrow(BadRequestException);
    });
  });

  describe('login', () => {
    const loginDto: LoginUserDto = {
      email: 'test@example.com',
      password: 'password123',
    };

    it('should login user successfully', async () => {
      userRepository.getUserByEmail.mockResolvedValue({
        ...mockUser,
        role: 'user',
      });
      (bcrypt.compare as jest.Mock).mockResolvedValue(true);
      tokenService.generateTokens.mockResolvedValue(mockTokens);
      tokenService.saveToken.mockResolvedValue({} as any);

      const result = await service.login(loginDto, mockRequest, 'anonymous');

      expect(result).toEqual({
        ...mockTokens,
        user: expect.any(UserPayloadDto),
      });
      expect(userRepository.getUserByEmail).toHaveBeenCalledWith(
          loginDto.email,
      );
      expect(bcrypt.compare).toHaveBeenCalledWith(
          loginDto.password,
          mockUser.password,
      );
      expect(tokenService.generateTokens).toHaveBeenCalled();
      expect(tokenService.saveToken).toHaveBeenCalledWith(
          mockUserId,
          mockTokens.refreshToken,
          mockRequest,
      );
    });

    it('should throw NotFoundException when user not found', async () => {
      userRepository.getUserByEmail.mockResolvedValue(null);

      await expect(
          service.login(loginDto, mockRequest, 'anonymous'),
      ).rejects.toThrow(NotFoundException);
    });

    it('should throw UnauthorizedException when password is incorrect', async () => {
      userRepository.getUserByEmail.mockResolvedValue(mockUser);
      (bcrypt.compare as jest.Mock).mockResolvedValue(false);

      await expect(
          service.login(loginDto, mockRequest, 'anonymous'),
      ).rejects.toThrow(UnauthorizedException);
    });
  });

  describe('logout', () => {
    it('should logout user successfully', async () => {
      const refreshToken = 'refresh-token-123';
      tokenService.removeToken.mockResolvedValue({} as any);

      const result = await service.logout(refreshToken, 'anonymous');

      expect(result).toBeDefined();
      expect(tokenService.removeToken).toHaveBeenCalledWith(refreshToken);
    });
  });

  describe('getRefresh', () => {
    it('should refresh tokens successfully', async () => {
      const refreshToken = 'valid-refresh-token';
      const userData = { id: mockUserId };
      const tokenFromDb = { id: 'token-id', userId: mockUserId } as any;

      tokenService.validateRefreshToken.mockResolvedValue(userData);
      tokenService.findToken.mockResolvedValue(tokenFromDb);
      userRepository.getUserById.mockResolvedValue({
        ...mockUser,
        role: 'user',
      });
      tokenService.generateTokens.mockResolvedValue(mockTokens);
      tokenService.saveToken.mockResolvedValue({} as any);

      const result = await service.getRefresh(refreshToken, 'anonymous');

      expect(result).toEqual({
        ...mockTokens,
        user: expect.any(UserPayloadDto),
      });
      expect(tokenService.validateRefreshToken).toHaveBeenCalledWith(
          refreshToken,
      );
      expect(tokenService.findToken).toHaveBeenCalledWith(refreshToken);
      expect(userRepository.getUserById).toHaveBeenCalledWith(mockUserId);
      expect(tokenService.generateTokens).toHaveBeenCalled();
      expect(tokenService.saveToken).toHaveBeenCalledWith(
          mockUserId,
          mockTokens.refreshToken,
      );
    });

    it('should throw UnauthorizedException when refresh token is missing', async () => {
      await expect(service.getRefresh('', 'anonymous')).rejects.toThrow(
          UnauthorizedException,
      );
    });

    it('should throw NotFoundException when token not found in database', async () => {
      tokenService.validateRefreshToken.mockResolvedValue({ id: mockUserId });
      tokenService.findToken.mockResolvedValue(null);

      await expect(
          service.getRefresh('invalid-token', 'anonymous'),
      ).rejects.toThrow(NotFoundException);
    });

    it('should throw NotFoundException when user not found', async () => {
      tokenService.validateRefreshToken.mockResolvedValue({ id: mockUserId });
      tokenService.findToken.mockResolvedValue({} as any);
      userRepository.getUserById.mockResolvedValue(null);

      await expect(
          service.getRefresh('valid-token', 'anonymous'),
      ).rejects.toThrow(NotFoundException);
    });
  });

  describe('submitPassword', () => {
    it('should submit password successfully', async () => {
      const hashPassword = 'hashed-password';
      userRepository.submitPassword.mockResolvedValue({} as any);

      const result = await service.submitPassword(
          hashPassword,
          mockUserId,
          'anonymous',
      );

      expect(result).toBeDefined();
      expect(userRepository.submitPassword).toHaveBeenCalledWith(
          hashPassword,
          mockUserId,
      );
    });
  });

  describe('findOrCreateGoogleUser', () => {
    const mockGoogleUser = {
      email: 'google@example.com',
      googleId: 'google-123',
    };

    it('should return existing user when found by Google ID', async () => {
      userRepository.getUserByGoogleId.mockResolvedValue(mockUser);
      userRepository.getUserByEmail.mockResolvedValue(null);

      const result = await service.findOrCreateGoogleUser(
          mockGoogleUser,
          'google',
      );

      expect(result).toEqual(mockUser);
      expect(userRepository.getUserByGoogleId).toHaveBeenCalledWith(
          'google-123',
      );
      expect(userRepository.getUserByEmail).not.toHaveBeenCalled();
      expect(userRepository.createUser).not.toHaveBeenCalled();
    });

    it('should update existing user with Google ID when found by email', async () => {
      const userWithoutGoogleId = { ...mockUser, googleId: null };
      const updatedUser = { ...mockUser, googleId: 'google-123' };

      userRepository.getUserByGoogleId.mockResolvedValue(null);
      userRepository.getUserByEmail.mockResolvedValue(userWithoutGoogleId);
      userRepository.updateUser.mockResolvedValue(updatedUser);

      const result = await service.findOrCreateGoogleUser(
          mockGoogleUser,
          'google',
      );

      expect(result).toEqual(updatedUser);
      expect(userRepository.getUserByGoogleId).toHaveBeenCalledWith(
          'google-123',
      );
      expect(userRepository.getUserByEmail).toHaveBeenCalledWith(
          'google@example.com',
      );
      expect(userRepository.updateUser).toHaveBeenCalledWith(mockUserId, {
        googleId: 'google-123',
      });
    });

    it('should create new user when not found', async () => {
      userRepository.getUserByGoogleId.mockResolvedValue(null);
      userRepository.getUserByEmail.mockResolvedValue(null);
      (bcrypt.hash as jest.Mock).mockResolvedValue('random-hash');
      userRepository.createUser.mockResolvedValue({
        ...mockUser,
        email: mockGoogleUser.email,
        googleId: mockGoogleUser.googleId,
        password: 'random-hash',
      });

      const result = await service.findOrCreateGoogleUser(
          mockGoogleUser,
          'google',
      );

      expect(result).toBeDefined();
      expect(userRepository.createUser).toHaveBeenCalledWith(
          mockGoogleUser.email,
          'random-hash',
          '',
          true,
          mockGoogleUser.googleId,
      );
    });
  });
});