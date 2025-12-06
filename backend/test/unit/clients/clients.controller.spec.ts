import { Test, TestingModule } from '@nestjs/testing';
import { ClientsController } from '../../../src/clients/clients.controller';
import { ClientsService } from '../../../src/clients/clients.service';
import { ClientInfoDto } from '../../../src/dto/clients.dto';
import { ConflictException, NotFoundException } from '@nestjs/common';
import { PinoLogger } from 'nestjs-pino';

jest.mock('uuid', () => ({
  v4: jest.fn(() => 'mocked-uuid-v4'),
}));

const mockClientsService = {
  getProfile: jest.fn(),
  updateProfile: jest.fn(),
};

const mockPinoLogger: Partial<PinoLogger> = {
  info: jest.fn(),
  error: jest.fn(),
  debug: jest.fn(),
  warn: jest.fn(),
  setContext: jest.fn(),
};

describe('ClientsController', () => {
  let controller: ClientsController;
  let service: typeof mockClientsService;
  let logger: typeof mockPinoLogger;

  const mockUserId = 'user-123';
  const mockProfile = {
    name: 'John Doe',
    email: 'john@example.com',
  };
  const mockUpdatedProfile = {
    id: mockUserId,
    name: 'John Updated',
    email: 'john.updated@example.com',
  };

  const mockRequest = {
    user: {
      id: mockUserId,
    },
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [ClientsController],
      providers: [
        {
          provide: ClientsService,
          useValue: mockClientsService,
        },
        {
          provide: PinoLogger,
          useValue: mockPinoLogger,
        },
      ],
    }).compile();

    controller = module.get<ClientsController>(ClientsController);
    service = module.get(ClientsService);
    logger = module.get(PinoLogger);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('GET /profiles/me', () => {
    it('should return profile successfully', async () => {
      service.getProfile.mockResolvedValue(mockProfile);

      const result = await controller.getProfile(mockRequest, 'user');

      expect(result).toEqual(mockProfile);
      expect(service.getProfile).toHaveBeenCalledWith(mockUserId, 'user');
    });

    it('should propagate NotFoundException from service', async () => {
      service.getProfile.mockRejectedValue(new NotFoundException());

      await expect(controller.getProfile(mockRequest, 'user')).rejects.toThrow(
        NotFoundException,
      );
    });

    it('should handle missing user ID in request', async () => {
      const requestWithoutUser = {};

      // В контроллере используется req.user?.id, поэтому будет undefined
      service.getProfile.mockResolvedValue(mockProfile);

      const result = await controller.getProfile(
        requestWithoutUser as any,
        'user',
      );

      expect(result).toEqual(mockProfile);
      expect(service.getProfile).toHaveBeenCalledWith(undefined, 'user');
    });
  });

  describe('PATCH /profiles/me', () => {
    const updateDto: ClientInfoDto = {
      name: 'Updated Name',
      email: 'updated@example.com',
    };

    it('should update profile successfully', async () => {
      service.updateProfile.mockResolvedValue(mockUpdatedProfile);

      const result = await controller.updateProfile(
        updateDto,
        mockRequest,
        'user',
      );

      expect(result).toEqual(mockUpdatedProfile);
      expect(service.updateProfile).toHaveBeenCalledWith(
        mockUserId,
        updateDto,
        'user',
      );
    });

    it('should handle ConflictException when email already exists', async () => {
      service.updateProfile.mockRejectedValue(new ConflictException());

      await expect(
        controller.updateProfile(updateDto, mockRequest, 'user'),
      ).rejects.toThrow(ConflictException);
    });

    it('should handle NotFoundException when profile not found', async () => {
      service.updateProfile.mockRejectedValue(new NotFoundException());

      await expect(
        controller.updateProfile(updateDto, mockRequest, 'user'),
      ).rejects.toThrow(NotFoundException);
    });

    it('should handle partial update (name only)', async () => {
      const partialDto: ClientInfoDto = { name: 'New Name' };
      const updatedProfile = { ...mockUpdatedProfile, name: 'New Name' };
      service.updateProfile.mockResolvedValue(updatedProfile);

      const result = await controller.updateProfile(
        partialDto,
        mockRequest,
        'user',
      );

      expect(result).toEqual(updatedProfile);
    });

    it('should handle partial update (email only)', async () => {
      const partialDto: ClientInfoDto = { email: 'new@example.com' };
      const updatedProfile = {
        ...mockUpdatedProfile,
        email: 'new@example.com',
      };
      service.updateProfile.mockResolvedValue(updatedProfile);

      const result = await controller.updateProfile(
        partialDto,
        mockRequest,
        'user',
      );

      expect(result).toEqual(updatedProfile);
    });

    it('should handle empty update DTO', async () => {
      const emptyDto: ClientInfoDto = {};
      service.updateProfile.mockResolvedValue(mockProfile);

      const result = await controller.updateProfile(
        emptyDto,
        mockRequest,
        'user',
      );

      expect(result).toEqual(mockProfile);
    });
  });
});
