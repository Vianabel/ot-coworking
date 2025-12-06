import { Test, TestingModule } from '@nestjs/testing';
import { FavoriteController } from '../../../src/favorite/favorite.controller';
import { FavoriteService } from '../../../src/favorite/favorite.service';
import { CreateFavoriteDto } from '../../../src/dto/favorite.dto';
import { ConflictException, NotFoundException } from '@nestjs/common';
import { PinoLogger } from 'nestjs-pino';

const mockFavoriteService = {
  getUserFavorites: jest.fn(),
  checkIsFavorite: jest.fn(),
  getFavoriteCount: jest.fn(),
  addFavorite: jest.fn(),
  removeFavoriteById: jest.fn(),
};

const mockPinoLogger = {
  setContext: jest.fn(),
  info: jest.fn(),
  debug: jest.fn(),
  warn: jest.fn(),
  error: jest.fn(),
};

describe('FavoriteController', () => {
  let controller: FavoriteController;
  let service: typeof mockFavoriteService;

  const mockUserId = 'user123';
  const mockCoworkingId = 1;
  const mockUserRole = 'user';

  const mockPaginatedResult = {
    data: [{ id: 1, name: 'Test Coworking' }],
    total: 1,
    totalPages: 1,
  };

  const mockFavorite = {
    id: 1,
    userId: mockUserId,
    coworkingId: mockCoworkingId,
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [FavoriteController],
      providers: [
        {
          provide: FavoriteService,
          useValue: mockFavoriteService,
        },
        {
          provide: PinoLogger,
          useValue: mockPinoLogger,
        },
      ],
    }).compile();

    controller = module.get<FavoriteController>(FavoriteController);
    service = module.get(FavoriteService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('GET /favorites', () => {
    it('should return paginated favorites', async () => {
      const mockRequest = { user: { id: mockUserId } };
      service.getUserFavorites.mockResolvedValue(mockPaginatedResult);

      const result = await controller.getFavorites(
        mockRequest,
        1,
        10,
        'test',
        mockUserRole,
      );

      expect(result).toEqual(mockPaginatedResult);
      expect(service.getUserFavorites).toHaveBeenCalledWith(
        mockUserId,
        1,
        10,
        'test',
        mockUserRole,
      );
    });

    it('should use default query parameters', async () => {
      const mockRequest = { user: { id: mockUserId } };
      service.getUserFavorites.mockResolvedValue(mockPaginatedResult);

      const result = await controller.getFavorites(
        mockRequest,
        undefined,
        undefined,
        undefined,
        mockUserRole,
      );

      expect(service.getUserFavorites).toHaveBeenCalledWith(
        mockUserId,
        1,
        10,
        '',
        mockUserRole,
      );
    });
  });

  describe('GET /favorites/check/:coworkingId', () => {
    it('should check if coworking is favorite', async () => {
      const mockRequest = { user: { id: mockUserId } };
      service.checkIsFavorite.mockResolvedValue(true);

      const result = await controller.checkIsFavorite(
        mockRequest,
        mockCoworkingId,
        mockUserRole,
      );

      expect(result).toEqual({ isFavorite: true });
      expect(service.checkIsFavorite).toHaveBeenCalledWith(
        mockUserId,
        mockCoworkingId,
        mockUserRole,
      );
    });
  });

  describe('GET /favorites/count/:coworkingId', () => {
    it('should return favorite count', async () => {
      service.getFavoriteCount.mockResolvedValue(5);

      const result = await controller.getFavoriteCount(
        mockCoworkingId,
        mockUserRole,
      );

      expect(result).toEqual({ count: 5 });
      expect(service.getFavoriteCount).toHaveBeenCalledWith(
        mockCoworkingId,
        mockUserRole,
      );
    });
  });

  describe('POST /favorites', () => {
    const createDto: CreateFavoriteDto = {
      coworkingId: mockCoworkingId,
    };

    it('should add favorite successfully', async () => {
      const mockRequest = { user: { id: mockUserId } };
      service.addFavorite.mockResolvedValue(mockFavorite);

      const result = await controller.addFavorite(
        createDto,
        mockRequest,
        mockUserRole,
      );

      expect(result).toEqual(mockFavorite);
      expect(service.addFavorite).toHaveBeenCalledWith(
        mockUserId,
        createDto,
        mockUserRole,
      );
    });

    it('should handle ConflictException when favorite already exists', async () => {
      const mockRequest = { user: { id: mockUserId } };
      service.addFavorite.mockRejectedValue(new ConflictException());

      await expect(
        controller.addFavorite(createDto, mockRequest, mockUserRole),
      ).rejects.toThrow(ConflictException);
    });

    it('should handle NotFoundException when coworking not found', async () => {
      const mockRequest = { user: { id: mockUserId } };
      service.addFavorite.mockRejectedValue(new NotFoundException());

      await expect(
        controller.addFavorite(createDto, mockRequest, mockUserRole),
      ).rejects.toThrow(NotFoundException);
    });
  });

  describe('DELETE /favorites/:coworkingId', () => {
    it('should remove favorite successfully', async () => {
      const mockRequest = { user: { id: mockUserId } };
      const successResponse = { message: 'Коворкинг удален из избранного' };
      service.removeFavoriteById.mockResolvedValue(successResponse);

      const result = await controller.removeFavoriteById(
        mockCoworkingId,
        mockRequest,
        mockUserRole,
      );

      expect(result).toEqual(successResponse);
      expect(service.removeFavoriteById).toHaveBeenCalledWith(
        mockUserId,
        mockCoworkingId,
        mockUserRole,
      );
    });

    it('should handle NotFoundException when favorite not found', async () => {
      const mockRequest = { user: { id: mockUserId } };
      service.removeFavoriteById.mockRejectedValue(new NotFoundException());

      await expect(
        controller.removeFavoriteById(
          mockCoworkingId,
          mockRequest,
          mockUserRole,
        ),
      ).rejects.toThrow(NotFoundException);
    });
  });
});
