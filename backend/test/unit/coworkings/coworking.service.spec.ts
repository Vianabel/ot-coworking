import { Test, TestingModule } from '@nestjs/testing';
import { CoworkingService } from '../../../src/coworkings/coworking.service';
import { CoworkingRepository } from '../../../src/coworkings/coworking.repository';
import { LocationRepository } from '../../../src/locations/location.repository';
import { ConflictException, NotFoundException } from '@nestjs/common';
import {
  CreateCoworkingDto,
  UpdateCoworkingDto,
} from '../../../src/dto/coworking.dto';
import { PinoLogger } from 'nestjs-pino';
import { MetricsService } from '../../../src/metrics/metrics.service';

const mockCoworkingRepository = {
  coworkingExists: jest.fn(),
  getCoworkingByIdWithPicture: jest.fn(),
  getCoworkingByIdWithPicturesAndFacilities: jest.fn(),
  getCoworkingByIdWithLocation: jest.fn(),
  createCoworking: jest.fn(),
  updateCoworking: jest.fn(),
  deleteCoworking: jest.fn(),
  findFilteredCoworking: jest.fn(),
  getCoworkingByIdWithFacilities: jest.fn(),
  copyFacilities: jest.fn(),
  getCoworkingByIdTime: jest.fn(),
};

const mockLocationRepository = {
  getFreeLocations: jest.fn(),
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
  recordCoworkingOperation: jest.fn(),
} as unknown as jest.Mocked<MetricsService>;

describe('CoworkingService', () => {
  let service: CoworkingService;
  let coworkingRepository: jest.Mocked<typeof mockCoworkingRepository>;
  let locationRepository: jest.Mocked<typeof mockLocationRepository>;
  let metricsService: jest.Mocked<typeof mockMetricsService>;
  let logger: jest.Mocked<typeof mockPinoLogger>;

  const mockUserId = 'user-123';
  const mockCoworkingId = 1;
  const mockCoworking = {
    id: mockCoworkingId,
    name: 'Test Coworking',
    capacity: 10,
    openingTime: new Date('09:00:00'),
    closingTime: new Date('18:00:00'),
    description: 'Test description',
    dateWhenOpen: new Date('2024-01-01'),
    status: true,
    price: 100,
    categoryId: 1,
    userId: mockUserId,
    locationId: 1,
    Pictures: [],
    Facilities: [],
  };

  const mockCoworkingWithDetails = {
    ...mockCoworking,
    Pictures: [{ id: 1, url: 'test.jpg' }],
    Facilities: [
      {
        id: 1,
        facilityTypeId: 1,
        quantity: 2,
        FacilityType: {
          id: 1,
          name: 'WiFi',
          FacilityCategory: { id: 1, name: 'Internet' },
          Properties: [],
        },
      },
    ],
  };

  const mockLocation = {
    id: 1,
    city: 'Test City',
    address: 'Test Address',
    latitude: 50.0,
    longitude: 30.0,
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        CoworkingService,
        {
          provide: CoworkingRepository,
          useValue: mockCoworkingRepository,
        },
        {
          provide: LocationRepository,
          useValue: mockLocationRepository,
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

    service = module.get<CoworkingService>(CoworkingService);
    coworkingRepository = module.get(CoworkingRepository);
    locationRepository = module.get(LocationRepository);
    metricsService = module.get(MetricsService);
    logger = module.get(PinoLogger);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('getFilteredCoworkings', () => {
    const mockFilters = {
      capacity: 5,
      minPrice: 50,
      maxPrice: 200,
      city: 'Test City',
      categoryId: 1,
      facilityTypeIds: [1, 2],
      status: true,
      sort: 'price_asc',
      takeImages: 3,
    };

    it('should return filtered coworkings with pagination', async () => {
      const mockData = [mockCoworking];
      const mockTotal = 1;
      coworkingRepository.findFilteredCoworking.mockResolvedValue({
        data: mockData,
        total: mockTotal,
      });

      const result = await service.getFilteredCoworkings(
        mockFilters,
        1,
        12,
        'user',
      );

      expect(result).toEqual({
        data: mockData,
        total: mockTotal,
        page: 1,
        totalPages: 1,
      });
      expect(coworkingRepository.findFilteredCoworking).toHaveBeenCalled();
    });

    it('should handle empty filters', async () => {
      const emptyFilters = {};
      const mockData = [mockCoworking];
      const mockTotal = 1;
      coworkingRepository.findFilteredCoworking.mockResolvedValue({
        data: mockData,
        total: mockTotal,
      });

      const result = await service.getFilteredCoworkings(
        emptyFilters,
        1,
        12,
        'user',
      );

      expect(result).toEqual({
        data: mockData,
        total: mockTotal,
        page: 1,
        totalPages: 1,
      });
    });

    it('should handle invalid page and limit values', async () => {
      const mockData = [mockCoworking];
      const mockTotal = 1;
      coworkingRepository.findFilteredCoworking.mockResolvedValue({
        data: mockData,
        total: mockTotal,
      });

      const result = await service.getFilteredCoworkings({}, 0, 0, 'user');

      expect(result.page).toBe(1);
      expect(result.totalPages).toBe(1);
    });
  });

  describe('getCoworkingById', () => {
    it('should return coworking when found', async () => {
      coworkingRepository.getCoworkingByIdWithPicturesAndFacilities.mockResolvedValue(
        mockCoworkingWithDetails,
      );

      const result = await service.getCoworkingById(mockCoworkingId, 'user');

      expect(result).toEqual(mockCoworkingWithDetails);
      expect(
        coworkingRepository.getCoworkingByIdWithPicturesAndFacilities,
      ).toHaveBeenCalledWith(mockCoworkingId);
    });

    it('should throw NotFoundException when coworking not found', async () => {
      coworkingRepository.getCoworkingByIdWithPicturesAndFacilities.mockResolvedValue(
        null,
      );

      await expect(service.getCoworkingById(999, 'user')).rejects.toThrow(
        NotFoundException,
      );
    });
  });

  describe('createCoworking', () => {
    const createDto: CreateCoworkingDto = {
      name: 'New Coworking',
      capacity: 20,
      openingTime: new Date('1970-01-01T09:00:00'),
      closingTime: new Date('1970-01-01T18:00:00'),
      description: 'New description',
      dateWhenOpen: new Date('2024-01-01'),
      status: true,
      price: 150,
      categoryId: 1,
      locationId: 1,
    };

    it('should create coworking successfully', async () => {
      const createdCoworking = { id: 2, ...createDto };
      coworkingRepository.createCoworking.mockResolvedValue(createdCoworking);

      const result = await service.createCoworking(
        mockUserId,
        createDto,
        'administrator',
      );

      expect(result).toEqual(createdCoworking);
      expect(coworkingRepository.createCoworking).toHaveBeenCalledWith(
        mockUserId,
        createDto,
      );
    });
  });

  describe('copyCoworking', () => {
    const locationId = 2;
    const originalCoworking = {
      ...mockCoworking,
      id: mockCoworkingId,
      Facilities: [
        {
          id: 1,
          coworkingId: mockCoworkingId,
          facilityTypeId: 1,
          quantity: 2,
        },
      ],
    };

    const freeLocations = [
      { id: 1, city: 'City1' },
      { id: 2, city: 'City2' },
    ];

    it('should copy coworking successfully', async () => {
      const copiedCoworking = { id: 3, name: 'Test Coworking (копия)' };
      coworkingRepository.getCoworkingByIdWithFacilities.mockResolvedValue(
        originalCoworking,
      );
      locationRepository.getFreeLocations.mockResolvedValue(freeLocations);
      coworkingRepository.createCoworking.mockResolvedValue(copiedCoworking);
      coworkingRepository.copyFacilities.mockResolvedValue({ count: 1 });
      coworkingRepository.getCoworkingByIdWithPicture.mockResolvedValue(
        copiedCoworking,
      );

      const result = await service.copyCoworking(
        mockCoworkingId,
        locationId,
        'administrator',
      );

      expect(result).toEqual(copiedCoworking);
      expect(
        coworkingRepository.getCoworkingByIdWithFacilities,
      ).toHaveBeenCalledWith(mockCoworkingId);
      expect(locationRepository.getFreeLocations).toHaveBeenCalled();
      expect(coworkingRepository.createCoworking).toHaveBeenCalledWith(
        originalCoworking.userId,
        expect.objectContaining({
          name: 'Test Coworking (копия)',
          locationId: locationId,
        }),
      );
      expect(coworkingRepository.copyFacilities).toHaveBeenCalledWith([
        {
          coworkingId: 3,
          facilityTypeId: 1,
          quantity: 2,
        },
      ]);
    });

    it('should throw NotFoundException when original coworking not found', async () => {
      coworkingRepository.getCoworkingByIdWithFacilities.mockResolvedValue(
        null,
      );

      await expect(
        service.copyCoworking(999, locationId, 'user'),
      ).rejects.toThrow(NotFoundException);
    });

    it('should throw ConflictException when location is not free', async () => {
      const busyLocationId = 99;
      coworkingRepository.getCoworkingByIdWithFacilities.mockResolvedValue(
        originalCoworking,
      );
      locationRepository.getFreeLocations.mockResolvedValue(freeLocations);

      await expect(
        service.copyCoworking(mockCoworkingId, busyLocationId, 'user'),
      ).rejects.toThrow(ConflictException);
    });

    it('should copy coworking without facilities', async () => {
      const coworkingWithoutFacilities = {
        ...originalCoworking,
        Facilities: [],
      };
      const copiedCoworking = { id: 3, name: 'Test Coworking (копия)' };

      coworkingRepository.getCoworkingByIdWithFacilities.mockResolvedValue(
        coworkingWithoutFacilities,
      );
      locationRepository.getFreeLocations.mockResolvedValue(freeLocations);
      coworkingRepository.createCoworking.mockResolvedValue(copiedCoworking);
      coworkingRepository.getCoworkingByIdWithPicture.mockResolvedValue(
        copiedCoworking,
      );

      const result = await service.copyCoworking(
        mockCoworkingId,
        locationId,
        'administrator',
      );

      expect(result).toEqual(copiedCoworking);
      expect(coworkingRepository.copyFacilities).not.toHaveBeenCalled();
    });
  });

  describe('updateCoworking', () => {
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
      coworkingRepository.coworkingExists.mockResolvedValue(true);
      coworkingRepository.updateCoworking.mockResolvedValue(updatedCoworking);

      const result = await service.updateCoworking(
        mockCoworkingId,
        updateDto,
        'administrator',
      );

      expect(result).toEqual(updatedCoworking);
      expect(coworkingRepository.coworkingExists).toHaveBeenCalledWith(
        mockCoworkingId,
      );
      expect(coworkingRepository.updateCoworking).toHaveBeenCalledWith(
        mockCoworkingId,
        updateDto,
      );
    });

    it('should update coworking with partialDto', async () => {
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
      coworkingRepository.coworkingExists.mockResolvedValue(true);
      coworkingRepository.updateCoworking.mockResolvedValue(updatedCoworking);

      const result = await service.updateCoworking(
        mockCoworkingId,
        partialDto,
        'administrator',
      );

      expect(result.name).toBe('Partial Update');
    });
  });

  describe('deleteCoworking', () => {
    it('should delete coworking successfully', async () => {
      coworkingRepository.coworkingExists.mockResolvedValue(true);
      coworkingRepository.deleteCoworking.mockResolvedValue(undefined);

      const result = await service.deleteCoworking(
        mockCoworkingId,
        'administrator',
      );

      expect(result).toEqual({ message: 'Coworking successfully deleted' });
      expect(coworkingRepository.coworkingExists).toHaveBeenCalledWith(
        mockCoworkingId,
      );
      expect(coworkingRepository.deleteCoworking).toHaveBeenCalledWith(
        mockCoworkingId,
      );
    });

    it('should throw NotFoundException when coworking to delete not found', async () => {
      coworkingRepository.coworkingExists.mockResolvedValue(false);

      await expect(service.deleteCoworking(999, 'user')).rejects.toThrow(
        NotFoundException,
      );
    });

    it('should not call delete when coworking does not exist', async () => {
      coworkingRepository.coworkingExists.mockResolvedValue(false);

      await expect(
        service.deleteCoworking(999, 'administrator'),
      ).rejects.toThrow(NotFoundException);

      expect(coworkingRepository.deleteCoworking).not.toHaveBeenCalled();
    });
  });

  describe('Edge cases', () => {
    it('should handle service errors gracefully', async () => {
      coworkingRepository.getCoworkingByIdWithPicturesAndFacilities.mockRejectedValue(
        new Error('Database error'),
      );

      await expect(service.getCoworkingById(1, 'user')).rejects.toThrow(
        'Database error',
      );
    });

    it('should handle null/undefined values in filters', async () => {
      const filtersWithNulls = {
        capacity: undefined,
        minPrice: null,
        maxPrice: undefined,
        city: '',
        categoryId: 0,
        facilityTypeIds: [],
        status: undefined,
        sort: undefined,
        takeImages: undefined,
      };
      const mockData = [mockCoworking];
      const mockTotal = 1;
      coworkingRepository.findFilteredCoworking.mockResolvedValue({
        data: mockData,
        total: mockTotal,
      });

      const result = await service.getFilteredCoworkings(
        filtersWithNulls as any,
        1,
        12,
        'user',
      );

      expect(result).toBeDefined();
    });
  });
});
