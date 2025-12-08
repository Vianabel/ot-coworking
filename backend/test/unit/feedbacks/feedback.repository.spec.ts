import { Test, TestingModule } from '@nestjs/testing';
import { FeedbackRepository } from '../../../src/feedbacks/feedback.repository';
import { PrismaService } from '../../../src/prisma.service';
import { MetricsService } from '../../../src/metrics/metrics.service';
import { PinoLogger } from 'nestjs-pino';

const mockPrismaService = {
  feedback: {
    findFirst: jest.fn(),
    findUnique: jest.fn(),
    findMany: jest.fn(),
    count: jest.fn(),
    create: jest.fn(),
    update: jest.fn(),
    delete: jest.fn(),
    aggregate: jest.fn(),
  },
  coworking: {
    update: jest.fn(),
  },
};

const mockPinoLogger = {
  setContext: jest.fn(),
  info: jest.fn(),
  debug: jest.fn(),
  warn: jest.fn(),
  error: jest.fn(),
};

const mockMetricsService = {
  trackDatabaseQuery: jest.fn(),
};

describe('FeedbackRepository', () => {
  let repository: FeedbackRepository;
  let prismaService: jest.Mocked<typeof mockPrismaService>;

  const mockUserId = 'user123';
  const mockCoworkingId = 1;
  const mockFeedbackId = 1;

  const mockFeedback = {
    id: mockFeedbackId,
    userId: mockUserId,
    coworkingId: mockCoworkingId,
    feedbackText: 'Great place!',
    rating: 5,
    dateOfFeedback: new Date(),
  };

  beforeEach(async () => {
    mockMetricsService.trackDatabaseQuery.mockImplementation(
      async (entity, operation, table, callback) => {
        return callback();
      },
    );

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        FeedbackRepository,
        {
          provide: PrismaService,
          useValue: mockPrismaService,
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

    repository = module.get<FeedbackRepository>(FeedbackRepository);
    prismaService = module.get(PrismaService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('getByUserAndCoworking', () => {
    it('should return feedback when found', async () => {
      prismaService.feedback.findFirst.mockResolvedValue(mockFeedback);

      const result = await repository.getByUserAndCoworking(
        mockUserId,
        mockCoworkingId,
      );

      expect(result).toEqual(mockFeedback);
      expect(prismaService.feedback.findFirst).toHaveBeenCalledWith({
        where: {
          coworkingId: mockCoworkingId,
          userId: mockUserId,
        },
      });
    });

    it('should return null when feedback not found', async () => {
      prismaService.feedback.findFirst.mockResolvedValue(null);

      const result = await repository.getByUserAndCoworking(
        mockUserId,
        mockCoworkingId,
      );

      expect(result).toBeNull();
    });
  });

  describe('getFeedbackById', () => {
    it('should return feedback by ID', async () => {
      prismaService.feedback.findUnique.mockResolvedValue(mockFeedback);

      const result = await repository.getFeedbackById(mockFeedbackId);

      expect(result).toEqual(mockFeedback);
      expect(prismaService.feedback.findUnique).toHaveBeenCalledWith({
        where: { id: mockFeedbackId },
      });
    });
  });

  describe('getFeedbacksWithPagination', () => {
    it('should return paginated feedbacks with search and userName filters', async () => {
      const mockFeedbacks = [mockFeedback];
      const mockTotal = 1;

      prismaService.feedback.findMany.mockResolvedValue(mockFeedbacks);
      prismaService.feedback.count.mockResolvedValue(mockTotal);

      const result = await repository.getFeedbacksWithPagination(
        mockCoworkingId,
        0,
        10,
        'test',
        'John',
      );

      expect(result).toEqual({ feedbacks: mockFeedbacks, total: mockTotal });
      expect(prismaService.feedback.findMany).toHaveBeenCalledWith({
        where: {
          coworkingId: mockCoworkingId,
          feedbackText: {
            contains: 'test',
            mode: 'insensitive',
          },
          User: {
            name: {
              contains: 'John',
              mode: 'insensitive',
            },
          },
        },
        orderBy: { dateOfFeedback: 'desc' },
        skip: 0,
        take: 10,
        include: {
          User: {
            select: { name: true },
          },
        },
      });
    });

    it('should return paginated feedbacks without filters', async () => {
      const mockFeedbacks = [mockFeedback];
      const mockTotal = 1;

      prismaService.feedback.findMany.mockResolvedValue(mockFeedbacks);
      prismaService.feedback.count.mockResolvedValue(mockTotal);

      const result = await repository.getFeedbacksWithPagination(
        mockCoworkingId,
        0,
        10,
        undefined,
        undefined,
      );

      expect(result).toEqual({ feedbacks: mockFeedbacks, total: mockTotal });
      expect(prismaService.feedback.findMany).toHaveBeenCalledWith({
        where: { coworkingId: mockCoworkingId },
        orderBy: { dateOfFeedback: 'desc' },
        skip: 0,
        take: 10,
        include: {
          User: {
            select: { name: true },
          },
        },
      });
    });
  });

  describe('createFeedback', () => {
    it('should create feedback and update coworking rating', async () => {
      prismaService.feedback.create.mockResolvedValue(mockFeedback);
      prismaService.feedback.aggregate.mockResolvedValue({
        _avg: { rating: 4.5 },
        _count: { rating: 1 },
      });
      prismaService.coworking.update.mockResolvedValue({ id: mockCoworkingId });

      const result = await repository.createFeedback(
        mockUserId,
        mockCoworkingId,
        'Great place!',
        5,
      );

      expect(result).toEqual(mockFeedback);
      expect(prismaService.feedback.create).toHaveBeenCalledWith({
        data: {
          userId: mockUserId,
          coworkingId: mockCoworkingId,
          feedbackText: 'Great place!',
          rating: 5,
        },
      });
      expect(prismaService.feedback.aggregate).toHaveBeenCalledWith({
        where: { coworkingId: mockCoworkingId },
        _avg: { rating: true },
        _count: { rating: true },
      });
      expect(prismaService.coworking.update).toHaveBeenCalledWith({
        where: { id: mockCoworkingId },
        data: {
          avgRating: 4.5,
          ratingCount: 1,
        },
      });
    });
  });

  describe('updateFeedback', () => {
    it('should update feedback and update coworking rating', async () => {
      const updatedFeedback = {
        ...mockFeedback,
        feedbackText: 'Updated!',
        rating: 4,
      };
      prismaService.feedback.update.mockResolvedValue(updatedFeedback);
      prismaService.feedback.findUnique.mockResolvedValue({
        coworkingId: mockCoworkingId,
      });
      prismaService.feedback.aggregate.mockResolvedValue({
        _avg: { rating: 4.5 },
        _count: { rating: 1 },
      });
      prismaService.coworking.update.mockResolvedValue({ id: mockCoworkingId });

      const result = await repository.updateFeedback(
        mockFeedbackId,
        'Updated!',
        4,
      );

      expect(result).toEqual(updatedFeedback);
      expect(prismaService.feedback.update).toHaveBeenCalledWith({
        where: { id: mockFeedbackId },
        data: {
          feedbackText: 'Updated!',
          rating: 4,
        },
      });
      expect(prismaService.feedback.findUnique).toHaveBeenCalledWith({
        where: { id: mockFeedbackId },
        select: { coworkingId: true },
      });
    });

    it('should not update coworking rating when coworkingId is null', async () => {
      const updatedFeedback = {
        ...mockFeedback,
        feedbackText: 'Updated!',
        rating: 4,
      };
      prismaService.feedback.update.mockResolvedValue(updatedFeedback);
      prismaService.feedback.findUnique.mockResolvedValue({
        coworkingId: null,
      });

      const result = await repository.updateFeedback(
        mockFeedbackId,
        'Updated!',
        4,
      );

      expect(result).toEqual(updatedFeedback);
      expect(prismaService.feedback.aggregate).not.toHaveBeenCalled();
    });
  });

  describe('deleteFeedback', () => {
    it('should delete feedback and update coworking rating', async () => {
      prismaService.feedback.delete.mockResolvedValue(mockFeedback);
      prismaService.feedback.findUnique.mockResolvedValue({
        coworkingId: mockCoworkingId,
      });
      prismaService.feedback.aggregate.mockResolvedValue({
        _avg: { rating: 4.5 },
        _count: { rating: 1 },
      });
      prismaService.coworking.update.mockResolvedValue({ id: mockCoworkingId });

      const result = await repository.deleteFeedback(mockFeedbackId);

      expect(result).toEqual(mockFeedback);
      expect(prismaService.feedback.delete).toHaveBeenCalledWith({
        where: { id: mockFeedbackId },
      });
    });
  });
});
