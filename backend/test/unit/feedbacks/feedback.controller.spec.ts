import { Test, TestingModule } from '@nestjs/testing';
import { FeedbackController } from '../../../src/feedbacks/feedback.controller';
import { FeedbackService } from '../../../src/feedbacks/feedback.service';
import { FeedbackDto } from '../../../src/dto/feedback.dto';
import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  NotFoundException,
} from '@nestjs/common';
import { PinoLogger } from 'nestjs-pino';

const mockFeedbackService = {
  getFeedbacksByCoworking: jest.fn(),
  createFeedback: jest.fn(),
  updateFeedback: jest.fn(),
  deleteFeedback: jest.fn(),
};

const mockPinoLogger = {
  setContext: jest.fn(),
  info: jest.fn(),
  debug: jest.fn(),
  warn: jest.fn(),
  error: jest.fn(),
};

describe('FeedbackController', () => {
  let controller: FeedbackController;
  let service: typeof mockFeedbackService;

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
  };

  const mockPaginatedResponse = {
    data: [mockFeedback],
    total: 1,
    page: 1,
    totalPages: 1,
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [FeedbackController],
      providers: [
        {
          provide: FeedbackService,
          useValue: mockFeedbackService,
        },
        {
          provide: PinoLogger,
          useValue: mockPinoLogger,
        },
      ],
    }).compile();

    controller = module.get<FeedbackController>(FeedbackController);
    service = module.get(FeedbackService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('GET /feedback/coworking/:id', () => {
    it('should return paginated feedbacks for coworking', async () => {
      service.getFeedbacksByCoworking.mockResolvedValue(mockPaginatedResponse);

      const result = await controller.getFeedbacksByCoworking(
        mockCoworkingId,
        1,
        10,
        'test',
        'John',
        mockUserRole,
      );

      expect(result).toEqual(mockPaginatedResponse);
      expect(service.getFeedbacksByCoworking).toHaveBeenCalledWith(
        mockCoworkingId,
        1,
        10,
        'test',
        'John',
        mockUserRole,
      );
    });

    it('should use default query parameters', async () => {
      service.getFeedbacksByCoworking.mockResolvedValue(mockPaginatedResponse);

      const result = await controller.getFeedbacksByCoworking(
        mockCoworkingId,
        undefined,
        undefined,
        undefined,
        undefined,
        mockUserRole,
      );

      expect(service.getFeedbacksByCoworking).toHaveBeenCalledWith(
        mockCoworkingId,
        1,
        10,
        undefined,
        undefined,
        mockUserRole,
      );
    });
  });

  describe('POST /feedback/coworking/:id', () => {
    const feedbackDto: FeedbackDto = {
      feedbackText: 'Great place!',
      rating: 5,
    };

    it('should create feedback successfully', async () => {
      const mockRequest = { user: { id: mockUserId } };
      service.createFeedback.mockResolvedValue(mockFeedback);

      const result = await controller.createFeedback(
        feedbackDto,
        mockRequest,
        mockCoworkingId,
        mockUserRole,
      );

      expect(result).toEqual(mockFeedback);
      expect(service.createFeedback).toHaveBeenCalledWith(
        mockUserId,
        feedbackDto,
        mockCoworkingId,
        mockUserRole,
      );
    });

    it('should handle NotFoundException when user or rental not found', async () => {
      const mockRequest = { user: { id: mockUserId } };
      service.createFeedback.mockRejectedValue(new NotFoundException());

      await expect(
        controller.createFeedback(
          feedbackDto,
          mockRequest,
          mockCoworkingId,
          mockUserRole,
        ),
      ).rejects.toThrow(NotFoundException);
    });

    it('should handle BadRequestException when feedback on same day', async () => {
      const mockRequest = { user: { id: mockUserId } };
      service.createFeedback.mockRejectedValue(new BadRequestException());

      await expect(
        controller.createFeedback(
          feedbackDto,
          mockRequest,
          mockCoworkingId,
          mockUserRole,
        ),
      ).rejects.toThrow(BadRequestException);
    });

    it('should handle ConflictException when feedback already exists', async () => {
      const mockRequest = { user: { id: mockUserId } };
      service.createFeedback.mockRejectedValue(new ConflictException());

      await expect(
        controller.createFeedback(
          feedbackDto,
          mockRequest,
          mockCoworkingId,
          mockUserRole,
        ),
      ).rejects.toThrow(ConflictException);
    });
  });

  describe('PATCH /feedback/:id', () => {
    const feedbackDto: FeedbackDto = {
      feedbackText: 'Updated feedback',
      rating: 4,
    };

    it('should update feedback successfully', async () => {
      const mockRequest = { user: { id: mockUserId, role: mockUserRole } };
      service.updateFeedback.mockResolvedValue({
        ...mockFeedback,
        ...feedbackDto,
      });

      const result = await controller.updateFeedback(
        mockFeedbackId,
        feedbackDto,
        mockRequest,
        mockUserRole,
      );

      expect(result).toEqual({ ...mockFeedback, ...feedbackDto });
      expect(service.updateFeedback).toHaveBeenCalledWith(
        mockFeedbackId,
        mockUserId,
        mockUserRole,
        feedbackDto,
        mockUserRole,
      );
    });

    it('should handle NotFoundException when feedback not found', async () => {
      const mockRequest = { user: { id: mockUserId, role: mockUserRole } };
      service.updateFeedback.mockRejectedValue(new NotFoundException());

      await expect(
        controller.updateFeedback(
          mockFeedbackId,
          feedbackDto,
          mockRequest,
          mockUserRole,
        ),
      ).rejects.toThrow(NotFoundException);
    });

    it('should handle ForbiddenException when user not authorized', async () => {
      const mockRequest = { user: { id: mockUserId, role: mockUserRole } };
      service.updateFeedback.mockRejectedValue(new ForbiddenException());

      await expect(
        controller.updateFeedback(
          mockFeedbackId,
          feedbackDto,
          mockRequest,
          mockUserRole,
        ),
      ).rejects.toThrow(ForbiddenException);
    });
  });

  describe('DELETE /feedback/:id', () => {
    it('should delete feedback successfully', async () => {
      const mockRequest = { user: { id: mockUserId, role: mockUserRole } };
      const successResponse = { message: 'Отзыв удалён' };
      service.deleteFeedback.mockResolvedValue(successResponse);

      const result = await controller.deleteFeedback(
        mockFeedbackId,
        mockRequest,
        mockUserRole,
      );

      expect(result).toEqual(successResponse);
      expect(service.deleteFeedback).toHaveBeenCalledWith(
        mockFeedbackId,
        mockUserId,
        mockUserRole,
        mockUserRole,
      );
    });

    it('should handle NotFoundException when feedback not found', async () => {
      const mockRequest = { user: { id: mockUserId, role: mockUserRole } };
      service.deleteFeedback.mockRejectedValue(new NotFoundException());

      await expect(
        controller.deleteFeedback(mockFeedbackId, mockRequest, mockUserRole),
      ).rejects.toThrow(NotFoundException);
    });

    it('should handle ForbiddenException when user not authorized', async () => {
      const mockRequest = { user: { id: mockUserId, role: mockUserRole } };
      service.deleteFeedback.mockRejectedValue(new ForbiddenException());

      await expect(
        controller.deleteFeedback(mockFeedbackId, mockRequest, mockUserRole),
      ).rejects.toThrow(ForbiddenException);
    });
  });
});
