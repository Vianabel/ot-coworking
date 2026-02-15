import { Test, TestingModule } from '@nestjs/testing';
import { FeedbackService } from '../../../src/feedbacks/feedback.service';
import { FeedbackRepository } from '../../../src/feedbacks/feedback.repository';
import { UserRepository } from '../../../src/repositories/user.repository';
import { RentalRepository } from '../../../src/payments/repositories/rental.repository';
import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  NotFoundException,
} from '@nestjs/common';
import { FeedbackDto } from '../../../src/dto/feedback.dto';
import { PinoLogger } from 'nestjs-pino';
import { MetricsService } from '../../../src/metrics/metrics.service';
import { Role } from '@prisma/client';

const mockFeedbackRepository = {
  getFeedbacksWithPagination: jest.fn(),
  getByUserAndCoworking: jest.fn(),
  createFeedback: jest.fn(),
  getFeedbackById: jest.fn(),
  updateFeedback: jest.fn(),
  deleteFeedback: jest.fn(),
};

const mockUserRepository = {
  getUserById: jest.fn(),
};

const mockRentalRepository = {
  getCompletedByUserAndCoworking: jest.fn(),
};

const mockPinoLogger = {
  setContext: jest.fn(),
  info: jest.fn(),
  debug: jest.fn(),
  warn: jest.fn(),
  error: jest.fn(),
};

const mockMetricsService = {
  trackOperation: jest.fn(),
};

describe('FeedbackService', () => {
  let service: FeedbackService;
  let feedbackRepository: jest.Mocked<typeof mockFeedbackRepository>;
  let userRepository: jest.Mocked<typeof mockUserRepository>;
  let rentalRepository: jest.Mocked<typeof mockRentalRepository>;

  const mockUserId = 'user123';
  const mockCoworkingId = 1;
  const mockFeedbackId = 1;
  const mockUserRole = 'user';

  const mockFeedback = {
    id: mockFeedbackId,
    userId: mockUserId,
    coworkingId: mockCoworkingId,
    feedbackText: 'Great place!',
    rating: 5,
    dateOfFeedback: new Date(),
    User: { name: 'John Doe' },
  };

  const mockUser = {
    id: mockUserId,
    name: 'John Doe',
    email: 'john@example.com',
    role: Role.user,
  };

  const mockRental = {
    id: 1,
    userId: mockUserId,
    coworkingId: mockCoworkingId,
    date_of_rent: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000), // 2 days ago
    status: 'completed',
  };

  beforeEach(async () => {
    mockMetricsService.trackOperation.mockImplementation(
      async (entity, operation, userRole, callback) => {
        return callback();
      },
    );

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        FeedbackService,
        {
          provide: FeedbackRepository,
          useValue: mockFeedbackRepository,
        },
        {
          provide: UserRepository,
          useValue: mockUserRepository,
        },
        {
          provide: RentalRepository,
          useValue: mockRentalRepository,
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

    service = module.get<FeedbackService>(FeedbackService);
    feedbackRepository = module.get(FeedbackRepository);
    userRepository = module.get(UserRepository);
    rentalRepository = module.get(RentalRepository);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('getFeedbacksByCoworking', () => {
    it('should return paginated feedbacks', async () => {
      feedbackRepository.getFeedbacksWithPagination.mockResolvedValue({
        feedbacks: [mockFeedback],
        total: 1,
      });

      const result = await service.getFeedbacksByCoworking(
        mockCoworkingId,
        1,
        10,
        'test',
        'John',
        mockUserRole,
      );

      expect(result).toEqual({
        data: [
          {
            id: mockFeedback.id,
            feedbackText: mockFeedback.feedbackText,
            rating: mockFeedback.rating,
            dateOfFeedback: mockFeedback.dateOfFeedback,
            userId: mockFeedback.userId,
            name: mockFeedback.User.name,
          },
        ],
        total: 1,
        page: 1,
        totalPages: 1,
      });

      expect(
        feedbackRepository.getFeedbacksWithPagination,
      ).toHaveBeenCalledWith(mockCoworkingId, 0, 10, 'test', 'John');
    });

    it('should use default name when User is null', async () => {
      const feedbackWithoutUser = { ...mockFeedback, User: null };
      feedbackRepository.getFeedbacksWithPagination.mockResolvedValue({
        feedbacks: [feedbackWithoutUser],
        total: 1,
      });

      const result = await service.getFeedbacksByCoworking(
        mockCoworkingId,
        1,
        10,
        undefined,
        undefined,
        mockUserRole,
      );

      expect(result.data[0].name).toBe('Аноним');
    });
  });

  describe('createFeedback', () => {
    const feedbackDto: FeedbackDto = {
      feedbackText: 'Great place!',
      rating: 5,
    };

    it('should create feedback successfully', async () => {
      userRepository.getUserById.mockResolvedValue(mockUser);
      rentalRepository.getCompletedByUserAndCoworking.mockResolvedValue(
        mockRental,
      );
      feedbackRepository.getByUserAndCoworking.mockResolvedValue(null);
      feedbackRepository.createFeedback.mockResolvedValue(mockFeedback);

      const result = await service.createFeedback(
        mockUserId,
        feedbackDto,
        mockCoworkingId,
        mockUserRole,
      );

      expect(result).toEqual(mockFeedback);
      expect(userRepository.getUserById).toHaveBeenCalledWith(mockUserId);
      expect(
        rentalRepository.getCompletedByUserAndCoworking,
      ).toHaveBeenCalledWith(mockUserId, mockCoworkingId);
      expect(feedbackRepository.getByUserAndCoworking).toHaveBeenCalledWith(
        mockUserId,
        mockCoworkingId,
      );
      expect(feedbackRepository.createFeedback).toHaveBeenCalledWith(
        mockUserId,
        mockCoworkingId,
        feedbackDto.feedbackText,
        feedbackDto.rating,
      );
    });

    it('should throw NotFoundException when user not found', async () => {
      userRepository.getUserById.mockResolvedValue(null);

      await expect(
        service.createFeedback(
          mockUserId,
          feedbackDto,
          mockCoworkingId,
          mockUserRole,
        ),
      ).rejects.toThrow(NotFoundException);
    });

    it('should throw NotFoundException when rental record not found', async () => {
      userRepository.getUserById.mockResolvedValue(mockUser);
      rentalRepository.getCompletedByUserAndCoworking.mockResolvedValue(null);

      await expect(
        service.createFeedback(
          mockUserId,
          feedbackDto,
          mockCoworkingId,
          mockUserRole,
        ),
      ).rejects.toThrow(NotFoundException);
    });

    it('should throw BadRequestException when trying to leave feedback on same day', async () => {
      userRepository.getUserById.mockResolvedValue(mockUser);
      const todayRental = { ...mockRental, date_of_rent: new Date() };
      rentalRepository.getCompletedByUserAndCoworking.mockResolvedValue(
        todayRental,
      );

      await expect(
        service.createFeedback(
          mockUserId,
          feedbackDto,
          mockCoworkingId,
          mockUserRole,
        ),
      ).rejects.toThrow(BadRequestException);
    });

    it('should throw ConflictException when feedback already exists', async () => {
      userRepository.getUserById.mockResolvedValue(mockUser);
      rentalRepository.getCompletedByUserAndCoworking.mockResolvedValue(
        mockRental,
      );
      feedbackRepository.getByUserAndCoworking.mockResolvedValue(mockFeedback);

      await expect(
        service.createFeedback(
          mockUserId,
          feedbackDto,
          mockCoworkingId,
          mockUserRole,
        ),
      ).rejects.toThrow(ConflictException);
    });
  });

  describe('updateFeedback', () => {
    const feedbackDto: FeedbackDto = {
      feedbackText: 'Updated feedback',
      rating: 4,
    };

    it('should update feedback successfully when user is owner', async () => {
      userRepository.getUserById.mockResolvedValue(mockUser);
      feedbackRepository.getFeedbackById.mockResolvedValue(mockFeedback);
      feedbackRepository.updateFeedback.mockResolvedValue({
        ...mockFeedback,
        ...feedbackDto,
      });

      const result = await service.updateFeedback(
        mockFeedbackId,
        mockUserId,
        Role.user,
        feedbackDto,
        mockUserRole,
      );

      expect(result).toEqual({ ...mockFeedback, ...feedbackDto });
      expect(userRepository.getUserById).toHaveBeenCalledWith(mockUserId);
      expect(feedbackRepository.getFeedbackById).toHaveBeenCalledWith(
        mockFeedbackId,
      );
      expect(feedbackRepository.updateFeedback).toHaveBeenCalledWith(
        mockFeedbackId,
        feedbackDto.feedbackText,
        feedbackDto.rating,
      );
    });

    it('should update feedback successfully when user is administrator', async () => {
      userRepository.getUserById.mockResolvedValue(mockUser);
      feedbackRepository.getFeedbackById.mockResolvedValue(mockFeedback);
      feedbackRepository.updateFeedback.mockResolvedValue({
        ...mockFeedback,
        ...feedbackDto,
      });

      const result = await service.updateFeedback(
        mockFeedbackId,
        'admin123',
        Role.administrator,
        feedbackDto,
        mockUserRole,
      );

      expect(result).toEqual({ ...mockFeedback, ...feedbackDto });
    });

    it('should throw NotFoundException when user not found', async () => {
      userRepository.getUserById.mockResolvedValue(null);

      await expect(
        service.updateFeedback(
          mockFeedbackId,
          mockUserId,
          Role.user,
          feedbackDto,
          mockUserRole,
        ),
      ).rejects.toThrow(NotFoundException);
    });

    it('should throw NotFoundException when feedback not found', async () => {
      userRepository.getUserById.mockResolvedValue(mockUser);
      feedbackRepository.getFeedbackById.mockResolvedValue(null);

      await expect(
        service.updateFeedback(
          mockFeedbackId,
          mockUserId,
          Role.user,
          feedbackDto,
          mockUserRole,
        ),
      ).rejects.toThrow(NotFoundException);
    });

    it('should throw ForbiddenException when user is not owner and not admin', async () => {
      userRepository.getUserById.mockResolvedValue(mockUser);
      const otherUserFeedback = { ...mockFeedback, userId: 'otherUser' };
      feedbackRepository.getFeedbackById.mockResolvedValue(otherUserFeedback);

      await expect(
        service.updateFeedback(
          mockFeedbackId,
          mockUserId,
          Role.user,
          feedbackDto,
          mockUserRole,
        ),
      ).rejects.toThrow(ForbiddenException);
    });
  });

  describe('deleteFeedback', () => {
    it('should delete feedback successfully when user is owner', async () => {
      feedbackRepository.getFeedbackById.mockResolvedValue(mockFeedback);
      feedbackRepository.deleteFeedback.mockResolvedValue(undefined);

      const result = await service.deleteFeedback(
        mockFeedbackId,
        mockUserId,
        Role.user,
        mockUserRole,
      );

      expect(result).toEqual({ message: 'Отзыв удалён' });
      expect(feedbackRepository.getFeedbackById).toHaveBeenCalledWith(
        mockFeedbackId,
      );
      expect(feedbackRepository.deleteFeedback).toHaveBeenCalledWith(
        mockFeedbackId,
      );
    });

    it('should delete feedback successfully when user is administrator', async () => {
      feedbackRepository.getFeedbackById.mockResolvedValue(mockFeedback);
      feedbackRepository.deleteFeedback.mockResolvedValue(undefined);

      const result = await service.deleteFeedback(
        mockFeedbackId,
        'admin123',
        Role.administrator,
        mockUserRole,
      );

      expect(result).toEqual({ message: 'Отзыв удалён' });
    });

    it('should throw NotFoundException when feedback not found', async () => {
      feedbackRepository.getFeedbackById.mockResolvedValue(null);

      await expect(
        service.deleteFeedback(
          mockFeedbackId,
          mockUserId,
          Role.user,
          mockUserRole,
        ),
      ).rejects.toThrow(NotFoundException);
    });

    it('should throw ForbiddenException when user is not owner and not admin', async () => {
      const otherUserFeedback = { ...mockFeedback, userId: 'otherUser' };
      feedbackRepository.getFeedbackById.mockResolvedValue(otherUserFeedback);

      await expect(
        service.deleteFeedback(
          mockFeedbackId,
          mockUserId,
          Role.user,
          mockUserRole,
        ),
      ).rejects.toThrow(ForbiddenException);
    });
  });
});
