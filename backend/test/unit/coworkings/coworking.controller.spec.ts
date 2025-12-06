import { Test, TestingModule } from '@nestjs/testing';
import { CoworkingController } from '../../../src/coworkings/coworking.controller';
import { CoworkingService } from '../../../src/coworkings/coworking.service';
import {
  CreateCoworkingDto,
  UpdateCoworkingDto,
} from '../../../src/dto/coworking.dto';
import { ConflictException, NotFoundException } from '@nestjs/common';
import { PinoLogger } from 'nestjs-pino';

const mockCoworkingService = {
  getFilteredCoworkings: jest.fn(),
  getCoworkingById: jest.fn(),
  createCoworking: jest.fn(),
  copyCoworking: jest.fn(),
  updateCoworking: jest.fn(),
  deleteCoworking: jest.fn(),
};

const mockPinoLogger: Partial<PinoLogger> = {
  info: jest.fn(),
  error: jest.fn(),
  debug: jest.fn(),
  warn: jest.fn(),
  setContext: jest.fn(),
};

describe('CoworkingController', () => {
  let controller: CoworkingController;
  let service: typeof mockCoworkingService;
  let logger: typeof mockPinoLogger;

  const mockUserId = 'user-123';
  const mockCoworkingId = 1;
  const mockCoworking = {
    id: mockCoworkingId,
    name: 'Test Coworking',
    capacity: 10,
    price: 100,
    status: true,
    Pictures: [],
  };

  const mockRequest = {
    user: {
      id: mockUserId,
    },
  };

  const mockFilteredResponse = {
    data: [mockCoworking],
    total: 1,
    page: 1,
    totalPages: 1,
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [CoworkingController],
      providers: [
        {
          provide: CoworkingService,
          useValue: mockCoworkingService,
        },
        {
          provide: PinoLogger,
          useValue: mockPinoLogger,
        },
      ],
    }).compile();

    controller = module.get<CoworkingController>(CoworkingController);
    service = module.get(CoworkingService);
    logger = module.get(PinoLogger);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('GET /coworkings', () => {
    it('should return filtered coworkings with query parameters', async () => {
      service.getFilteredCoworkings.mockResolvedValue(mockFilteredResponse);

      const result = await controller.getFilteredCoworkings(
        'user',
        '10',
        '50',
        '200',
        'Test City',
        '1',
        '1,2',
        'true',
        'price_asc',
        '3',
        '1',
        '12',
      );

      expect(result).toEqual(mockFilteredResponse);
      expect(service.getFilteredCoworkings).toHaveBeenCalledWith(
        expect.objectContaining({
          capacity: 10,
          minPrice: 50,
          maxPrice: 200,
          city: 'Test City',
          categoryId: 1,
          facilityTypeIds: [1, 2],
          status: true,
          sort: 'price_asc',
          takeImages: 3,
          page: 1,
          limit: 12,
        }),
        1,
        12,
        'user',
      );
    });

    it('should handle empty query parameters', async () => {
      service.getFilteredCoworkings.mockResolvedValue(mockFilteredResponse);

      const result = await controller.getFilteredCoworkings('user');

      expect(result).toEqual(mockFilteredResponse);
      expect(service.getFilteredCoworkings).toHaveBeenCalledWith(
        expect.objectContaining({
          capacity: undefined,
          minPrice: undefined,
          maxPrice: undefined,
          city: undefined,
          categoryId: undefined,
          facilityTypeIds: [],
          status: undefined,
          sort: undefined,
          takeImages: undefined,
          page: 1,
          limit: 12,
        }),
        1,
        12,
        'user',
      );
    });

    it('should handle invalid page and limit values', async () => {
      service.getFilteredCoworkings.mockResolvedValue(mockFilteredResponse);

      const result = await controller.getFilteredCoworkings(
        'user',
        undefined,
        undefined,
        undefined,
        undefined,
        undefined,
        undefined,
        undefined,
        undefined,
        undefined,
        'invalid', // page
        'invalid', // limit
      );

      expect(result).toEqual(mockFilteredResponse);
      expect(service.getFilteredCoworkings).toHaveBeenCalledWith(
        expect.objectContaining({
          page: 1,
          limit: 12,
        }),
        1,
        12,
        'user',
      );
    });
  });

  describe('GET /coworkings/:id', () => {
    it('should return coworking by ID successfully', async () => {
      service.getCoworkingById.mockResolvedValue(mockCoworking);

      const result = await controller.getCoworkingById(mockCoworkingId, 'user');

      expect(result).toEqual(mockCoworking);
      expect(service.getCoworkingById).toHaveBeenCalledWith(
        mockCoworkingId,
        'user',
      );
    });

    it('should propagate NotFoundException from service', async () => {
      service.getCoworkingById.mockRejectedValue(new NotFoundException());

      await expect(controller.getCoworkingById(999, 'user')).rejects.toThrow(
        NotFoundException,
      );
    });
  });

  describe('POST /coworkings', () => {
    const createDto: CreateCoworkingDto = {
      name: 'New Coworking',
      capacity: 20,
      openingTime: new Date('1970-01-01T10:00:00'),
      closingTime: new Date('1970-01-01T19:00:00'),
      description: 'New description',
      dateWhenOpen: new Date('2024-02-01'),
      status: true,
      price: 150,
      categoryId: 1,
      locationId: 1,
    };

    it('should create coworking successfully', async () => {
      const createdCoworking = { id: 2, ...createDto };
      service.createCoworking.mockResolvedValue(createdCoworking);

      const result = await controller.createCoworking(
        mockRequest,
        createDto,
        'administrator',
      );

      expect(result).toEqual(createdCoworking);
      expect(service.createCoworking).toHaveBeenCalledWith(
        mockUserId,
        createDto,
        'administrator',
      );
    });

    it('should handle missing user ID in request', async () => {
      const requestWithoutUser = {};
      service.createCoworking.mockResolvedValue(mockCoworking);

      const result = await controller.createCoworking(
        requestWithoutUser as any,
        createDto,
        'user',
      );

      expect(result).toEqual(mockCoworking);
      expect(service.createCoworking).toHaveBeenCalledWith(
        undefined,
        createDto,
        'user',
      );
    });
  });

  describe('POST /coworkings/:id/copy', () => {
    const locationId = 2;

    it('should copy coworking successfully', async () => {
      const copiedCoworking = { id: 3, name: 'Test Coworking (копия)' };
      service.copyCoworking.mockResolvedValue(copiedCoworking);

      const result = await controller.copyCoworking(
        mockCoworkingId,
        { locationId },
        'administrator',
      );

      expect(result).toEqual(copiedCoworking);
      expect(service.copyCoworking).toHaveBeenCalledWith(
        mockCoworkingId,
        locationId,
        'administrator',
      );
    });

    it('should handle NotFoundException when original coworking not found', async () => {
      service.copyCoworking.mockRejectedValue(new NotFoundException());

      await expect(
        controller.copyCoworking(999, { locationId }, 'user'),
      ).rejects.toThrow(NotFoundException);
    });

    it('should handle ConflictException when location is not free', async () => {
      service.copyCoworking.mockRejectedValue(new ConflictException());

      await expect(
        controller.copyCoworking(mockCoworkingId, { locationId }, 'user'),
      ).rejects.toThrow(ConflictException);
    });
  });

  describe('PUT /coworkings/:id', () => {
    const updateDto: UpdateCoworkingDto = {
      name: 'Updated Coworking',
      capacity: 25,
      openingTime: new Date('1970-01-01T10:00:00'),
      closingTime: new Date('1970-01-01T19:00:00'),
      description: 'Updated description',
      dateWhenOpen: new Date('2024-02-01'),
      status: false,
      price: 200,
      categoryId: 2,
      locationId: 2,
    };

    it('should update coworking successfully', async () => {
      const updatedCoworking = { id: mockCoworkingId, ...updateDto };
      service.updateCoworking.mockResolvedValue(updatedCoworking);

      const result = await controller.updateCoworking(
        mockCoworkingId,
        updateDto,
        'administrator',
      );

      expect(result).toEqual(updatedCoworking);
      expect(service.updateCoworking).toHaveBeenCalledWith(
        mockCoworkingId,
        updateDto,
        'administrator',
      );
    });

    it('should handle NotFoundException when coworking not found', async () => {
      service.updateCoworking.mockRejectedValue(new NotFoundException());

      await expect(
        controller.updateCoworking(999, updateDto, 'user'),
      ).rejects.toThrow(NotFoundException);
    });

    it('should handle partial update', async () => {
      const partialDto: UpdateCoworkingDto = {
        name: 'Partial Update',
        capacity: 0,
        openingTime: new Date('1970-01-01T10:00:00'),
        closingTime: new Date('1970-01-01T19:00:00'),
        description: '',
        dateWhenOpen: new Date('2024-02-01'),
        status: false,
        locationId: 0,
        categoryId: 0,
        price: 0,
      };
      const updatedCoworking = { id: mockCoworkingId, ...partialDto };
      service.updateCoworking.mockResolvedValue(updatedCoworking);

      const result = await controller.updateCoworking(
        mockCoworkingId,
        partialDto,
        'administrator',
      );

      expect(result).toEqual(updatedCoworking);
    });
  });

  describe('DELETE /coworkings/:id', () => {
    it('should delete coworking successfully', async () => {
      const successResponse = { message: 'Coworking successfully deleted' };
      service.deleteCoworking.mockResolvedValue(successResponse);

      const result = await controller.deleteCoworking(
        mockCoworkingId,
        'administrator',
      );

      expect(result).toEqual(successResponse);
      expect(service.deleteCoworking).toHaveBeenCalledWith(
        mockCoworkingId,
        'administrator',
      );
    });

    it('should handle NotFoundException when coworking not found', async () => {
      service.deleteCoworking.mockRejectedValue(new NotFoundException());

      await expect(controller.deleteCoworking(999, 'user')).rejects.toThrow(
        NotFoundException,
      );
    });
  });
});
