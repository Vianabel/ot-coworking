import { Test, TestingModule } from '@nestjs/testing';
import { AuthController } from '../../../src/auth/auth.controller';
import { AuthService } from '../../../src/auth/auth.service';
import { TokenService } from '../../../src/auth/tokens/token.service';
import {
  CreateUserDto,
  LoginUserDto,
  UserPayloadDto,
} from '../../../src/dto/users.dto';
import {
  ConflictException,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { PinoLogger } from 'nestjs-pino';
import { Role } from '@prisma/client';

const mockAuthService = {
  registration: jest.fn(),
  login: jest.fn(),
  logout: jest.fn(),
  getRefresh: jest.fn(),
  activateEmail: jest.fn(),
  submitPassword: jest.fn(),
  findOrCreateGoogleUser: jest.fn(),
};

const mockTokenService = {
  generateTokens: jest.fn(),
  saveToken: jest.fn(),
};

const mockPinoLogger: Partial<PinoLogger> = {
  info: jest.fn(),
  error: jest.fn(),
  debug: jest.fn(),
  warn: jest.fn(),
  setContext: jest.fn(),
};

describe('AuthController', () => {
  let controller: AuthController;
  let authService: typeof mockAuthService;
  let tokenService: typeof mockTokenService;
  let logger: typeof mockPinoLogger;

  const mockUserId = 'user-123';
  const mockUser = {
    id: mockUserId,
    email: 'test@example.com',
    isActivated: false,
    googleId: null,
    role: Role.user,
  };

  const mockTokens = {
    accessToken: 'access-token-123',
    refreshToken: 'refresh-token-123',
  };

  const mockRequest = {
    user: { id: mockUserId },
    cookies: {},
    headers: {},
    params: {},
  } as any;

  const mockResponse = {
    cookie: jest.fn(),
    clearCookie: jest.fn(),
    json: jest.fn(),
    sendStatus: jest.fn(),
    redirect: jest.fn(),
  } as any;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [AuthController],
      providers: [
        {
          provide: AuthService,
          useValue: mockAuthService,
        },
        {
          provide: TokenService,
          useValue: mockTokenService,
        },
        {
          provide: PinoLogger,
          useValue: mockPinoLogger,
        },
      ],
    }).compile();

    controller = module.get<AuthController>(AuthController);
    authService = module.get(AuthService);
    tokenService = module.get(TokenService);
    logger = module.get(PinoLogger);

    mockResponse.json.mockImplementation((data) => data);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('googleLoginCallback', () => {
    it('should handle Google OAuth callback successfully', async () => {
      const googleUser = {
        email: 'google@example.com',
        googleId: 'google-123',
      };
      mockRequest.user = googleUser;
      authService.findOrCreateGoogleUser.mockResolvedValue(mockUser);
      tokenService.generateTokens.mockResolvedValue(mockTokens);
      tokenService.saveToken.mockResolvedValue({} as any);

      process.env.CLIENT_URL = 'http://localhost:5173';

      await controller.googleLoginCallback(mockRequest, mockResponse);

      expect(authService.findOrCreateGoogleUser).toHaveBeenCalledWith(
        googleUser,
        'google',
      );
      expect(tokenService.generateTokens).toHaveBeenCalledWith(
        expect.objectContaining(mockUser),
      );
      expect(tokenService.saveToken).toHaveBeenCalledWith(
        mockUserId,
        mockTokens.refreshToken,
        mockRequest,
      );
      expect(mockResponse.cookie).toHaveBeenCalledWith(
        'refreshToken',
        mockTokens.refreshToken,
        expect.any(Object),
      );
      expect(mockResponse.redirect).toHaveBeenCalledWith(
        'http://localhost:5173/login/success?accessToken=access-token-123',
      );
    });

    it('should redirect to login on error', async () => {
      mockRequest.user = {};
      authService.findOrCreateGoogleUser.mockRejectedValue(
        new Error('Google auth failed'),
      );
      process.env.CLIENT_URL = 'http://localhost:5173';

      await controller.googleLoginCallback(mockRequest, mockResponse);

      expect(mockResponse.redirect).toHaveBeenCalledWith(
        'http://localhost:5173/login?error=google_auth_failed',
      );
    });
  });

  describe('registration', () => {
    const createDto: CreateUserDto = {
      email: 'new@example.com',
      password: 'password123',
    };

    it('should register user successfully', async () => {
      const userData = {
        user: new UserPayloadDto(mockUser),
        accessToken: mockTokens.accessToken,
        refreshToken: mockTokens.refreshToken,
      };
      authService.registration.mockResolvedValue(userData);

      const result = await controller.registration(
        createDto,
        mockRequest,
        mockResponse,
        'anonymous',
      );

      expect(result).toEqual({
        refreshToken: mockTokens.refreshToken,
        accessToken: mockTokens.accessToken,
        user: expect.objectContaining({
          id: mockUserId,
          email: mockUser.email,
        }),
      });
      expect(authService.registration).toHaveBeenCalledWith(
        createDto,
        mockRequest,
        'anonymous',
      );
      expect(mockResponse.cookie).toHaveBeenCalledWith(
        'refreshToken',
        mockTokens.refreshToken,
        expect.any(Object),
      );
    });

    it('should propagate ConflictException from service', async () => {
      authService.registration.mockRejectedValue(new ConflictException());

      await expect(
        controller.registration(
          createDto,
          mockRequest,
          mockResponse,
          'anonymous',
        ),
      ).rejects.toThrow(ConflictException);
    });
  });

  describe('login', () => {
    const loginDto: LoginUserDto = {
      email: 'test@example.com',
      password: 'password123',
    };

    it('should login user successfully', async () => {
      const userData = {
        user: new UserPayloadDto(mockUser),
        accessToken: mockTokens.accessToken,
        refreshToken: mockTokens.refreshToken,
      };
      authService.login.mockResolvedValue(userData);

      const result = await controller.login(
        loginDto,
        mockResponse,
        mockRequest,
        'anonymous',
      );

      expect(result).toEqual({
        refreshToken: mockTokens.refreshToken,
        accessToken: mockTokens.accessToken,
        user: expect.objectContaining({
          id: mockUserId,
          email: mockUser.email,
        }),
      });
      expect(authService.login).toHaveBeenCalledWith(
        loginDto,
        mockRequest,
        'anonymous',
      );
      expect(mockResponse.cookie).toHaveBeenCalledWith(
        'refreshToken',
        mockTokens.refreshToken,
        expect.any(Object),
      );
    });

    it('should propagate NotFoundException from service', async () => {
      authService.login.mockRejectedValue(new NotFoundException());

      await expect(
        controller.login(loginDto, mockResponse, mockRequest, 'anonymous'),
      ).rejects.toThrow(NotFoundException);
    });

    it('should propagate UnauthorizedException from service', async () => {
      authService.login.mockRejectedValue(new UnauthorizedException());

      await expect(
        controller.login(loginDto, mockResponse, mockRequest, 'anonymous'),
      ).rejects.toThrow(UnauthorizedException);
    });
  });

  describe('logout', () => {
    it('should logout user successfully', async () => {
      mockRequest.cookies = { refreshToken: 'refresh-token-123' };
      authService.logout.mockResolvedValue({} as any);

      await controller.logout(mockRequest, mockResponse, 'anonymous');

      expect(authService.logout).toHaveBeenCalledWith(
        'refresh-token-123',
        'anonymous',
      );
      expect(mockResponse.clearCookie).toHaveBeenCalledWith('refreshToken');
      expect(mockResponse.sendStatus).toHaveBeenCalledWith(200);
    });

    it('should handle logout without refresh token', async () => {
      mockRequest.cookies = {};
      authService.logout.mockResolvedValue({} as any);

      await controller.logout(mockRequest, mockResponse, 'anonymous');

      expect(authService.logout).toHaveBeenCalledWith(undefined, 'anonymous');
    });
  });

  describe('getRefresh', () => {
    it('should refresh tokens successfully', async () => {
      mockRequest.cookies = { refreshToken: 'refresh-token-123' };
      const userData = {
        user: new UserPayloadDto(mockUser),
        accessToken: 'new-access-token',
        refreshToken: 'new-refresh-token',
      };
      authService.getRefresh.mockResolvedValue(userData);

      const result = await controller.getRefresh(
        mockRequest,
        mockResponse,
        'anonymous',
      );

      expect(result).toEqual({
        accessToken: 'new-access-token',
        user: expect.objectContaining({
          id: mockUserId,
          email: mockUser.email,
        }),
      });
      expect(authService.getRefresh).toHaveBeenCalledWith(
        'refresh-token-123',
        'anonymous',
      );
      expect(mockResponse.cookie).toHaveBeenCalledWith(
        'refreshToken',
        'new-refresh-token',
        expect.any(Object),
      );
    });

    it('should throw UnauthorizedException when refresh token is missing', async () => {
      mockRequest.cookies = {};

      await expect(
        controller.getRefresh(mockRequest, mockResponse, 'anonymous'),
      ).rejects.toThrow(UnauthorizedException);
    });

    it('should propagate service errors', async () => {
      mockRequest.cookies = { refreshToken: 'invalid-token' };
      authService.getRefresh.mockRejectedValue(new NotFoundException());

      await expect(
        controller.getRefresh(mockRequest, mockResponse, 'anonymous'),
      ).rejects.toThrow(NotFoundException);
    });
  });

  describe('activateEmail', () => {
    it('should activate email and redirect', async () => {
      mockRequest.params = { link: 'activation-link-123' };
      authService.activateEmail.mockResolvedValue({} as any);
      process.env.CLIENT_URL = 'http://localhost:5173';

      await controller.activateEmail(mockRequest, mockResponse, 'anonymous');

      expect(authService.activateEmail).toHaveBeenCalledWith(
        'activation-link-123',
        'anonymous',
      );
      expect(mockResponse.redirect).toHaveBeenCalledWith(
        'http://localhost:5173',
      );
    });
  });

  describe('submitPassword', () => {
    it('should submit password successfully', async () => {
      mockRequest.user = { id: mockUserId };
      const body = { password: 'hashed-password' };
      authService.submitPassword.mockResolvedValue(true);

      const result = await controller.submitPassword(
        mockRequest,
        body,
        'anonymous',
      );

      expect(result).toEqual({ isValid: true });
      expect(authService.submitPassword).toHaveBeenCalledWith(
        'hashed-password',
        mockUserId,
        'anonymous',
      );
    });

    it('should throw NotFoundException when password is missing', async () => {
      mockRequest.user = { id: mockUserId };
      const body = { password: '' };

      await expect(
        controller.submitPassword(mockRequest, body, 'anonymous'),
      ).rejects.toThrow(NotFoundException);
    });
  });
});
