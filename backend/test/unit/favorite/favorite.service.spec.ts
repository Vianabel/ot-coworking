import { Test, TestingModule } from '@nestjs/testing';
import { FavoriteService } from '../../../src/favorite/favorite.service';
import { FavoriteRepository } from '../../../src/favorite/favorite.repository';
import { CoworkingRepository } from '../../../src/coworkings/coworking.repository';
import { ConflictException, NotFoundException } from '@nestjs/common';
import { CreateFavoriteDto } from '../../../src/dto/favorite.dto';
import { PinoLogger } from 'nestjs-pino';
import { MetricsService } from '../../../src/metrics/metrics.service';

const mockFavoriteRepository = {
  getUserFavorites: jest.fn(),
  getFavoriteByUserAndCoworking: jest.fn(),
  createFavorite: jest.fn(),
  deleteFavorite: jest.fn(),
  getFavoriteCountByCoworking: jest.fn(),
};

const mockCoworkingRepository = {
  coworkingExists: jest.fn(),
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

describe('FavoriteService', () => {
  let service: FavoriteService;
  let favoriteRepository: jest.Mocked<typeof mockFavoriteRepository>;
  let coworkingRepository: jest.Mocked<typeof mockCoworkingRepository>;

  const mockUserId = 'user123';
  const mockCoworkingId = 1;
  const mockUserRole = 'user';

  const mockFavorite = {
    id: 1,
    userId: mockUserId,
    coworkingId: mockCoworkingId,
    createdAt: new Date(),
  };

  const mockCoworking = {
    id: mockCoworkingId,
    name: 'Test Coworking',
    userFavorite: 5,
  };

  const mockPaginatedResult = {
    data: [mockCoworking],
    total: 1,
    totalPages: 1,
  };

  beforeEach(async () => {
    mockMetricsService.trackOperation.mockImplementation(
      async (entity, operation, userRole, callback) => {
        return callback();
      },
    );

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        FavoriteService,
        {
          provide: FavoriteRepository,
          useValue: mockFavoriteRepository,
        },
        {
          provide: CoworkingRepository,
          useValue: mockCoworkingRepository,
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

    service = module.get<FavoriteService>(FavoriteService);
    favoriteRepository = module.get(FavoriteRepository);
    coworkingRepository = module.get(CoworkingRepository);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('getUserFavorites', () => {
    it('should return paginated favorites', async () => {
      favoriteRepository.getUserFavorites.mockResolvedValue(
        mockPaginatedResult,
      );

      const result = await service.getUserFavorites(
        mockUserId,
        1,
        10,
        'test',
        mockUserRole,
      );

      expect(result).toEqual(mockPaginatedResult);
      expect(favoriteRepository.getUserFavorites).toHaveBeenCalledWith(
        mockUserId,
        1,
        10,
        'test',
      );
    });
  });

  describe('addFavorite', () => {
    const createDto: CreateFavoriteDto = {
      coworkingId: mockCoworkingId,
    };

    it('should add favorite successfully', async () => {
      coworkingRepository.coworkingExists.mockResolvedValue(mockCoworking);
      favoriteRepository.getFavoriteByUserAndCoworking.mockResolvedValue(null);
      favoriteRepository.createFavorite.mockResolvedValue(mockFavorite);

      const result = await service.addFavorite(
        mockUserId,
        createDto,
        mockUserRole,
      );

      expect(result).toEqual(mockFavorite);
      expect(coworkingRepository.coworkingExists).toHaveBeenCalledWith(
        mockCoworkingId,
      );
      expect(
        favoriteRepository.getFavoriteByUserAndCoworking,
      ).toHaveBeenCalledWith(mockUserId, mockCoworkingId);
      expect(favoriteRepository.createFavorite).toHaveBeenCalledWith(
        mockUserId,
        mockCoworkingId,
      );
    });

    it('should throw NotFoundException when coworking does not exist', async () => {
      coworkingRepository.coworkingExists.mockResolvedValue(null);

      await expect(
        service.addFavorite(mockUserId, createDto, mockUserRole),
      ).rejects.toThrow(NotFoundException);
    });

    it('should throw ConflictException when favorite already exists', async () => {
      coworkingRepository.coworkingExists.mockResolvedValue(mockCoworking);
      favoriteRepository.getFavoriteByUserAndCoworking.mockResolvedValue(
        mockFavorite,
      );

      await expect(
        service.addFavorite(mockUserId, createDto, mockUserRole),
      ).rejects.toThrow(ConflictException);
    });
  });

  describe('removeFavoriteById', () => {
    it('should remove favorite successfully', async () => {
      favoriteRepository.getFavoriteByUserAndCoworking.mockResolvedValue(
        mockFavorite,
      );
      favoriteRepository.deleteFavorite.mockResolvedValue(undefined);

      const result = await service.removeFavoriteById(
        mockUserId,
        mockCoworkingId,
        mockUserRole,
      );

      expect(result).toEqual({ message: 'Коворкинг удален из избранного' });
      expect(
        favoriteRepository.getFavoriteByUserAndCoworking,
      ).toHaveBeenCalledWith(mockUserId, mockCoworkingId);
      expect(favoriteRepository.deleteFavorite).toHaveBeenCalledWith(
        mockUserId,
        mockCoworkingId,
      );
    });

    it('should throw NotFoundException when favorite does not exist', async () => {
      favoriteRepository.getFavoriteByUserAndCoworking.mockResolvedValue(null);

      await expect(
        service.removeFavoriteById(mockUserId, mockCoworkingId, mockUserRole),
      ).rejects.toThrow(NotFoundException);
    });
  });

  describe('getFavoriteCount', () => {
    it('should return favorite count', async () => {
      favoriteRepository.getFavoriteCountByCoworking.mockResolvedValue(5);

      const result = await service.getFavoriteCount(
        mockCoworkingId,
        mockUserRole,
      );

      expect(result).toBe(5);
      expect(
        favoriteRepository.getFavoriteCountByCoworking,
      ).toHaveBeenCalledWith(mockCoworkingId);
    });
  });

  describe('checkIsFavorite', () => {
    it('should return true when favorite exists', async () => {
      favoriteRepository.getFavoriteByUserAndCoworking.mockResolvedValue(
        mockFavorite,
      );

      const result = await service.checkIsFavorite(
        mockUserId,
        mockCoworkingId,
        mockUserRole,
      );

      expect(result).toBe(true);
      expect(
        favoriteRepository.getFavoriteByUserAndCoworking,
      ).toHaveBeenCalledWith(mockUserId, mockCoworkingId);
    });

    it('should return false when favorite does not exist', async () => {
      favoriteRepository.getFavoriteByUserAndCoworking.mockResolvedValue(null);

      const result = await service.checkIsFavorite(
        mockUserId,
        mockCoworkingId,
        mockUserRole,
      );

      expect(result).toBe(false);
    });
  });
});
