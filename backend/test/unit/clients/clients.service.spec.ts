import { Test, TestingModule } from '@nestjs/testing';
import { ClientsService } from '../../../src/clients/clients.service';
import { ClientRepository } from '../../../src/clients/client.repository';
import { ConflictException, NotFoundException } from '@nestjs/common';
import { ClientInfoDto } from '../../../src/dto/clients.dto';
import { PinoLogger } from 'nestjs-pino';
import { MetricsService } from '../../../src/metrics/metrics.service';

jest.mock('uuid', () => ({
  v4: jest.fn(() => 'mocked-uuid-v4'),
}));

const mockClientRepository = {
  getProfile: jest.fn(),
  findExistEmail: jest.fn(),
  getEmail: jest.fn(),
  updateEmailStatusAndLink: jest.fn(),
  updateProfile: jest.fn(),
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

describe('ClientsService', () => {
  let service: ClientsService;
  let repository: jest.Mocked<typeof mockClientRepository>;
  let metricsService: jest.Mocked<typeof mockMetricsService>;
  let logger: jest.Mocked<typeof mockPinoLogger>;

  const mockUserId = 'user-123';
  const mockProfile = {
    name: 'John Doe',
    email: 'john@example.com',
  };
  const mockUpdatedProfile = {
    id: mockUserId,
    name: 'John Updated',
    email: 'john@example.com',
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ClientsService,
        {
          provide: ClientRepository,
          useValue: mockClientRepository,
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

    service = module.get<ClientsService>(ClientsService);
    repository = module.get(ClientRepository);
    metricsService = module.get(MetricsService);
    logger = module.get(PinoLogger);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('getProfile', () => {
    it('should return profile successfully when found', async () => {
      repository.getProfile.mockResolvedValue(mockProfile);

      const result = await service.getProfile(mockUserId, 'user');

      expect(result).toEqual(mockProfile);
      expect(repository.getProfile).toHaveBeenCalledWith(mockUserId);
    });

    it('should throw NotFoundException when profile not found', async () => {
      repository.getProfile.mockResolvedValue(null);

      await expect(
        service.getProfile('non-existent-id', 'user'),
      ).rejects.toThrow(NotFoundException);
    });

    it('should handle empty profile data', async () => {
      const emptyProfile = { name: null, email: null };
      repository.getProfile.mockResolvedValue(emptyProfile);

      const result = await service.getProfile(mockUserId, 'user');

      expect(result).toEqual(emptyProfile);
    });
  });

  describe('updateProfile', () => {
    const updateDto: ClientInfoDto = {
      name: 'Updated Name',
      email: 'updated@example.com',
    };

    it('should update profile successfully with new name only', async () => {
      const nameOnlyDto: ClientInfoDto = { name: 'Updated Name' };

      repository.findExistEmail.mockResolvedValue(null);
      repository.getEmail.mockResolvedValue('john@example.com');
      repository.updateProfile.mockResolvedValue(mockUpdatedProfile);

      const result = await service.updateProfile(
        mockUserId,
        nameOnlyDto,
        'user',
      );

      expect(result).toEqual(mockUpdatedProfile);
      expect(repository.findExistEmail).not.toHaveBeenCalled();
      expect(repository.updateProfile).toHaveBeenCalledWith(
        undefined,
        nameOnlyDto.name,
        mockUserId,
      );
    });

    it('should update profile successfully with new email only', async () => {
      const emailOnlyDto: ClientInfoDto = { email: 'newemail@example.com' };

      repository.findExistEmail.mockResolvedValue(null);
      repository.getEmail.mockResolvedValue('john@example.com');
      repository.updateEmailStatusAndLink.mockResolvedValue(undefined);
      repository.updateProfile.mockResolvedValue({
        ...mockUpdatedProfile,
        email: 'newemail@example.com',
      });

      const result = await service.updateProfile(
        mockUserId,
        emailOnlyDto,
        'user',
      );

      expect(result).toEqual({
        ...mockUpdatedProfile,
        email: 'newemail@example.com',
      });
      expect(repository.findExistEmail).toHaveBeenCalledWith(
        emailOnlyDto.email,
        mockUserId,
      );
      expect(repository.updateEmailStatusAndLink).toHaveBeenCalledWith(
        mockUserId,
        emailOnlyDto.email,
      );
    });

    it('should update profile successfully with both name and email', async () => {
      repository.findExistEmail.mockResolvedValue(null);
      repository.getEmail.mockResolvedValue('john@example.com');
      repository.updateEmailStatusAndLink.mockResolvedValue(undefined);
      repository.updateProfile.mockResolvedValue({
        ...mockUpdatedProfile,
        name: updateDto.name,
        email: updateDto.email,
      });

      const result = await service.updateProfile(mockUserId, updateDto, 'user');

      expect(result).toEqual({
        ...mockUpdatedProfile,
        name: updateDto.name,
        email: updateDto.email,
      });
      expect(repository.findExistEmail).toHaveBeenCalledWith(
        updateDto.email,
        mockUserId,
      );
    });

    it('should throw ConflictException when email already exists', async () => {
      repository.findExistEmail.mockResolvedValue({ id: 'other-user-id' });

      await expect(
        service.updateProfile(mockUserId, updateDto, 'user'),
      ).rejects.toThrow(ConflictException);
    });

    it('should not call updateEmailStatusAndLink when email unchanged', async () => {
      const sameEmailDto: ClientInfoDto = {
        email: 'john@example.com',
        name: 'Updated Name',
      };

      repository.findExistEmail.mockResolvedValue(null);
      repository.getEmail.mockResolvedValue('john@example.com');
      repository.updateProfile.mockResolvedValue(mockUpdatedProfile);

      const result = await service.updateProfile(
        mockUserId,
        sameEmailDto,
        'user',
      );

      expect(result).toEqual(mockUpdatedProfile);
      expect(repository.updateEmailStatusAndLink).not.toHaveBeenCalled();
    });

    it('should handle partial updates without email', async () => {
      const partialDto: ClientInfoDto = { name: 'New Name' };

      repository.findExistEmail.mockResolvedValue(null);
      repository.getEmail.mockResolvedValue('john@example.com');
      repository.updateProfile.mockResolvedValue({
        ...mockUpdatedProfile,
        name: 'New Name',
      });

      const result = await service.updateProfile(
        mockUserId,
        partialDto,
        'user',
      );

      expect(result.name).toBe('New Name');
    });

    it('should handle partial updates without name', async () => {
      const partialDto: ClientInfoDto = { email: 'new@example.com' };

      repository.findExistEmail.mockResolvedValue(null);
      repository.getEmail.mockResolvedValue('john@example.com');
      repository.updateEmailStatusAndLink.mockResolvedValue(undefined);
      repository.updateProfile.mockResolvedValue({
        ...mockUpdatedProfile,
        email: 'new@example.com',
      });

      const result = await service.updateProfile(
        mockUserId,
        partialDto,
        'user',
      );

      expect(result.email).toBe('new@example.com');
    });

    it('should handle update with empty DTO', async () => {
      const emptyDto: ClientInfoDto = {};

      repository.findExistEmail.mockResolvedValue(null);
      repository.getEmail.mockResolvedValue('john@example.com');
      repository.updateProfile.mockResolvedValue(mockProfile);

      const result = await service.updateProfile(mockUserId, emptyDto, 'user');

      expect(result).toEqual(mockProfile);
      expect(repository.findExistEmail).not.toHaveBeenCalled();
    });
  });

  describe('Edge cases', () => {
    it('should handle service errors gracefully', async () => {
      repository.getProfile.mockRejectedValue(new Error('Database error'));

      await expect(service.getProfile(mockUserId, 'user')).rejects.toThrow(
        'Database error',
      );
    });

    it('should handle null DTO values', async () => {
      const nullDto: ClientInfoDto = { name: null, email: null } as any;

      repository.findExistEmail.mockResolvedValue(null);
      repository.getEmail.mockResolvedValue('john@example.com');
      repository.updateProfile.mockResolvedValue({
        id: mockUserId,
        name: null,
        email: 'john@example.com',
      });

      const result = await service.updateProfile(mockUserId, nullDto, 'user');

      expect(result.name).toBeNull();
    });
  });
});
