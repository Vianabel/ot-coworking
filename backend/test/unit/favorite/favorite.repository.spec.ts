import { Test, TestingModule } from '@nestjs/testing';
import { FavoriteRepository } from '../../../src/favorite/favorite.repository';
import { PrismaService } from '../../../src/prisma.service';
import { MetricsService } from '../../../src/metrics/metrics.service';
import { PinoLogger } from 'nestjs-pino';
import { Prisma } from '@prisma/client';

const mockPrismaService = {
  favorite: {
    findMany: jest.fn(),
    count: jest.fn(),
    findUnique: jest.fn(),
    create: jest.fn(),
    delete: jest.fn(),
  },
  coworking: {
    findUnique: jest.fn(),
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

describe('FavoriteRepository', () => {
  let repository: FavoriteRepository;
  let prismaService: jest.Mocked<typeof mockPrismaService>;

  const mockUserId = 'user123';
  const mockCoworkingId = 1;

  const mockFavorite = {
    id: 1,
    userId: mockUserId,
    coworkingId: mockCoworkingId,
    createdAt: new Date(),
    Coworking: {
      id: mockCoworkingId,
      name: 'Test Coworking',
      Pictures: [{ id: 1, url: 'test.jpg' }],
      Location: { id: 1, address: 'Test Address' },
      Category: { id: 1, name: 'Test Category' },
    },
  };

  const mockCoworking = {
    id: mockCoworkingId,
    name: 'Test Coworking',
    userFavorite: 5,
  };

  beforeEach(async () => {
    mockMetricsService.trackDatabaseQuery.mockImplementation(
      async (entity, operation, table, callback) => {
        return callback();
      },
    );

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        FavoriteRepository,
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

    repository = module.get<FavoriteRepository>(FavoriteRepository);
    prismaService = module.get(PrismaService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('getUserFavorites', () => {
    it('should return paginated favorites with search', async () => {
      const mockFavorites = [mockFavorite];
      const mockTotal = 1;

      prismaService.favorite.findMany.mockResolvedValue(mockFavorites);
      prismaService.favorite.count.mockResolvedValue(mockTotal);

      const result = await repository.getUserFavorites(
        mockUserId,
        1,
        10,
        'test',
      );

      expect(result).toEqual({
        data: [mockFavorite.Coworking],
        total: mockTotal,
        totalPages: 1,
      });

      expect(prismaService.favorite.findMany).toHaveBeenCalledWith({
        where: {
          userId: mockUserId,
          Coworking: {
            name: {
              contains: 'test',
              mode: Prisma.QueryMode.insensitive,
            },
          },
        },
        include: expect.any(Object),
        skip: 0,
        take: 10,
        orderBy: { createdAt: 'desc' },
      });

      expect(prismaService.favorite.count).toHaveBeenCalledWith({
        where: expect.any(Object),
      });
    });

    it('should return paginated favorites without search', async () => {
      const mockFavorites = [mockFavorite];
      const mockTotal = 1;

      prismaService.favorite.findMany.mockResolvedValue(mockFavorites);
      prismaService.favorite.count.mockResolvedValue(mockTotal);

      const result = await repository.getUserFavorites(mockUserId, 1, 10, '');

      expect(prismaService.favorite.findMany).toHaveBeenCalledWith({
        where: { userId: mockUserId },
        include: expect.any(Object),
        skip: 0,
        take: 10,
        orderBy: { createdAt: 'desc' },
      });
    });
  });

  describe('getFavoriteByUserAndCoworking', () => {
    it('should return favorite when found', async () => {
      prismaService.favorite.findUnique.mockResolvedValue(mockFavorite);

      const result = await repository.getFavoriteByUserAndCoworking(
        mockUserId,
        mockCoworkingId,
      );

      expect(result).toEqual(mockFavorite);
      expect(prismaService.favorite.findUnique).toHaveBeenCalledWith({
        where: {
          userId_coworkingId: {
            userId: mockUserId,
            coworkingId: mockCoworkingId,
          },
        },
      });
    });

    it('should return null when favorite not found', async () => {
      prismaService.favorite.findUnique.mockResolvedValue(null);

      const result = await repository.getFavoriteByUserAndCoworking(
        mockUserId,
        mockCoworkingId,
      );

      expect(result).toBeNull();
    });
  });

  describe('createFavorite', () => {
    it('should create favorite and update coworking count', async () => {
      prismaService.favorite.create.mockResolvedValue(mockFavorite);
      prismaService.coworking.update.mockResolvedValue(mockCoworking);

      const result = await repository.createFavorite(
        mockUserId,
        mockCoworkingId,
      );

      expect(result).toEqual(mockFavorite);
      expect(prismaService.favorite.create).toHaveBeenCalledWith({
        data: {
          userId: mockUserId,
          coworkingId: mockCoworkingId,
        },
      });
      expect(prismaService.coworking.update).toHaveBeenCalledWith({
        where: { id: mockCoworkingId },
        data: {
          userFavorite: {
            increment: 1,
          },
        },
      });
    });
  });

  describe('deleteFavorite', () => {
    it('should delete favorite and update coworking count', async () => {
      prismaService.favorite.delete.mockResolvedValue(mockFavorite);
      prismaService.coworking.update.mockResolvedValue(mockCoworking);

      const result = await repository.deleteFavorite(
        mockUserId,
        mockCoworkingId,
      );

      expect(result).toEqual(mockFavorite);
      expect(prismaService.favorite.delete).toHaveBeenCalledWith({
        where: {
          userId_coworkingId: {
            userId: mockUserId,
            coworkingId: mockCoworkingId,
          },
        },
      });
      expect(prismaService.coworking.update).toHaveBeenCalledWith({
        where: { id: mockCoworkingId },
        data: {
          userFavorite: {
            decrement: 1,
          },
        },
      });
    });
  });

  describe('getFavoriteCountByCoworking', () => {
    it('should return favorite count', async () => {
      prismaService.coworking.findUnique.mockResolvedValue({ userFavorite: 5 });

      const result =
        await repository.getFavoriteCountByCoworking(mockCoworkingId);

      expect(result).toBe(5);
      expect(prismaService.coworking.findUnique).toHaveBeenCalledWith({
        where: { id: mockCoworkingId },
        select: { userFavorite: true },
      });
    });

    it('should return 0 when coworking not found', async () => {
      prismaService.coworking.findUnique.mockResolvedValue(null);

      const result =
        await repository.getFavoriteCountByCoworking(mockCoworkingId);

      expect(result).toBe(0);
    });
  });
});
