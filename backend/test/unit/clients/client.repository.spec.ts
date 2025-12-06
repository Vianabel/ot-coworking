import { Test, TestingModule } from '@nestjs/testing';
import { ClientRepository } from '../../../src/clients/client.repository';
import { PrismaService } from '../../../src/prisma.service';
import { EmailService } from '../../../src/email/email.service';
import { MetricsService } from '../../../src/metrics/metrics.service';
import { PinoLogger } from 'nestjs-pino';

jest.mock('uuid', () => ({
  v4: jest.fn(() => 'mocked-uuid-v4'),
}));

const mockPrismaService = {
  user: {
    findUnique: jest.fn(),
    findFirst: jest.fn(),
    update: jest.fn(),
  },
};

const mockEmailService = {
  sendActivationLink: jest.fn(),
};

const mockMetricsService = {
  trackDatabaseQuery: jest.fn(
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

const mockPinoLogger = {
  debug: jest.fn(),
  setContext: jest.fn(),
} as unknown as jest.Mocked<PinoLogger>;

describe('ClientRepository', () => {
  let repository: ClientRepository;
  let prisma: jest.Mocked<typeof mockPrismaService>;
  let emailService: jest.Mocked<typeof mockEmailService>;
  let metricsService: jest.Mocked<typeof mockMetricsService>;
  let logger: jest.Mocked<typeof mockPinoLogger>;

  const mockUserId = 'user-123';
  const mockUser = {
    id: mockUserId,
    name: 'John Doe',
    email: 'john@example.com',
    isActivated: true,
    activationLink: null,
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ClientRepository,
        {
          provide: PrismaService,
          useValue: mockPrismaService,
        },
        {
          provide: EmailService,
          useValue: mockEmailService,
        },
        {
          provide: MetricsService,
          useValue: mockMetricsService,
        },
        {
          provide: PinoLogger,
          useValue: mockPinoLogger,
        },
      ],
    }).compile();

    repository = module.get<ClientRepository>(ClientRepository);
    prisma = module.get(PrismaService);
    emailService = module.get(EmailService);
    metricsService = module.get(MetricsService);
    logger = module.get(PinoLogger);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('getProfile', () => {
    it('should return user profile successfully', async () => {
      const mockProfile = { name: 'John Doe', email: 'john@example.com' };
      prisma.user.findUnique.mockResolvedValue(mockProfile);

      const result = await repository.getProfile(mockUserId);

      expect(result).toEqual(mockProfile);
      expect(prisma.user.findUnique).toHaveBeenCalledWith({
        where: { id: mockUserId },
        select: { name: true, email: true },
      });
    });

    it('should return null when user not found', async () => {
      prisma.user.findUnique.mockResolvedValue(null);

      const result = await repository.getProfile('non-existent-id');

      expect(result).toBeNull();
    });
  });

  describe('findExistEmail', () => {
    it('should find existing email for another user', async () => {
      const otherUser = { id: 'other-user-id' };
      prisma.user.findFirst.mockResolvedValue(otherUser);

      const result = await repository.findExistEmail(
        'existing@example.com',
        mockUserId,
      );

      expect(result).toEqual(otherUser);
      expect(prisma.user.findFirst).toHaveBeenCalledWith({
        where: {
          email: 'existing@example.com',
          NOT: { id: mockUserId },
        },
        select: { id: true },
      });
    });

    it('should return null when email not found for other users', async () => {
      prisma.user.findFirst.mockResolvedValue(null);

      const result = await repository.findExistEmail(
        'new@example.com',
        mockUserId,
      );

      expect(result).toBeNull();
    });
  });

  describe('getEmail', () => {
    it('should return user email', async () => {
      prisma.user.findFirst.mockResolvedValue({ email: 'john@example.com' });

      const result = await repository.getEmail(mockUserId);

      expect(result).toBe('john@example.com');
    });

    it('should return null when user not found', async () => {
      prisma.user.findFirst.mockResolvedValue(null);

      const result = await repository.getEmail('non-existent-id');

      expect(result).toBeNull();
    });
  });

  describe('updateEmailStatusAndLink', () => {
    it('should update email and send activation link', async () => {
      const originalApiUrl = process.env.API_URL;
      process.env.API_URL = 'http://localhost:3000';
      const newEmail = 'new@example.com';
      prisma.user.update.mockResolvedValue({
        ...mockUser,
        email: newEmail,
        isActivated: false,
        activationLink: 'mocked-uuid-v4',
      });
      emailService.sendActivationLink.mockResolvedValue(undefined);

      await repository.updateEmailStatusAndLink(mockUserId, newEmail);

      expect(prisma.user.update).toHaveBeenCalledWith({
        where: { id: mockUserId },
        data: {
          isActivated: false,
          activationLink: 'mocked-uuid-v4',
          email: newEmail,
        },
      });
      expect(emailService.sendActivationLink).toHaveBeenCalledWith(
        newEmail,
        expect.stringContaining('/auth/activate/mocked-uuid-v4'),
      );
      process.env.API_URL = originalApiUrl;
    });

    it('should handle email service error gracefully', async () => {
      const newEmail = 'new@example.com';
      prisma.user.update.mockResolvedValue({
        ...mockUser,
        email: newEmail,
      });
      const consoleErrorSpy = jest.spyOn(console, 'error').mockImplementation();
      emailService.sendActivationLink.mockRejectedValue(
        new Error('SMTP error'),
      );

      await expect(
        repository.updateEmailStatusAndLink(mockUserId, newEmail),
      ).resolves.toBeUndefined();

      expect(consoleErrorSpy).toHaveBeenCalled();
      consoleErrorSpy.mockRestore();
    });
  });

  describe('updateProfile', () => {
    it('should update profile with both name and email', async () => {
      const updatedUser = {
        ...mockUser,
        name: 'John Updated',
        email: 'updated@example.com',
      };
      prisma.user.update.mockResolvedValue(updatedUser);

      const result = await repository.updateProfile(
        'updated@example.com',
        'John Updated',
        mockUserId,
      );

      expect(result).toEqual(updatedUser);
      expect(prisma.user.update).toHaveBeenCalledWith({
        where: { id: mockUserId },
        data: {
          email: 'updated@example.com',
          name: 'John Updated',
        },
      });
    });

    it('should update profile with name only', async () => {
      const updatedUser = {
        ...mockUser,
        name: 'John Updated',
      };
      prisma.user.update.mockResolvedValue(updatedUser);

      const result = await repository.updateProfile(
        undefined,
        'John Updated',
        mockUserId,
      );

      expect(result).toEqual(updatedUser);
      expect(prisma.user.update).toHaveBeenCalledWith({
        where: { id: mockUserId },
        data: {
          email: undefined,
          name: 'John Updated',
        },
      });
    });

    it('should update profile with email only', async () => {
      const updatedUser = {
        ...mockUser,
        email: 'updated@example.com',
      };
      prisma.user.update.mockResolvedValue(updatedUser);

      const result = await repository.updateProfile(
        'updated@example.com',
        undefined,
        mockUserId,
      );

      expect(result).toEqual(updatedUser);
      expect(prisma.user.update).toHaveBeenCalledWith({
        where: { id: mockUserId },
        data: {
          email: 'updated@example.com',
          name: undefined,
        },
      });
    });
  });
});
