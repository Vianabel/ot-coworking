import { Test, TestingModule } from '@nestjs/testing';
import { LocationService } from '../../../src/locations/location.service';
import { LocationRepository } from '../../../src/locations/location.repository';
import { CoworkingRepository } from '../../../src/coworkings/coworking.repository';
import { ConflictException, NotFoundException } from '@nestjs/common';
import {
  CreateLocationDto,
  UpdateLocationDto,
} from '../../../src/dto/location.dto';
import { PinoLogger } from 'nestjs-pino';
import { MetricsService } from '../../../src/metrics/metrics.service';

const mockLocationRepository = {
  getLocations: jest.fn(),
  getLocationsForMap: jest.fn(),
  getCities: jest.fn(),
  getLocationById: jest.fn(),
  getFreeLocations: jest.fn(),
  getLocationByParams: jest.fn(),
  createLocation: jest.fn(),
  updateLocation: jest.fn(),
  deleteLocation: jest.fn(),
};

const mockCoworkingRepository = {
  getCoworkingByIdWithLocation: jest.fn(),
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

describe('LocationService', () => {
  let service: LocationService;
  let locationRepository: jest.Mocked<typeof mockLocationRepository>;
  let coworkingRepository: jest.Mocked<typeof mockCoworkingRepository>;
  let metricsService: jest.Mocked<typeof mockMetricsService>;
  let logger: jest.Mocked<typeof mockPinoLogger>;

  const mockLocation = {
    id: 1,
    country: 'Test Country',
    city: 'Test City',
    street: 'Test Street',
    addres: 'Test Address',
    latitude: 50.0,
    longitude: 30.0,
  };

  const mockCoworkingWithLocation = {
    id: 1,
    name: 'Test Coworking',
    Location: mockLocation,
  };

  const mockFreeLocations = [
    { id: 2, city: 'Free City 1', street: 'Free Street 1' },
    { id: 3, city: 'Free City 2', street: 'Free Street 2' },
  ];

  const mockCities = [
    { city: 'City 1' },
    { city: 'City 2' },
    { city: 'City 3' },
  ];

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        LocationService,
        {
          provide: LocationRepository,
          useValue: mockLocationRepository,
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

    service = module.get<LocationService>(LocationService);
    locationRepository = module.get(LocationRepository);
    coworkingRepository = module.get(CoworkingRepository);
    metricsService = module.get(MetricsService);
    logger = module.get(PinoLogger);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('getLocations', () => {
    it('should return paginated locations', async () => {
      const mockData = { locations: [mockLocation], totalCount: 1 };
      locationRepository.getLocations.mockResolvedValue(mockData);

      const result = await service.getLocations(1, 8, 'test', 'user');

      expect(result).toEqual({
        data: [mockLocation],
        total: 1,
        page: 1,
        totalPages: 1,
      });
      expect(locationRepository.getLocations).toHaveBeenCalledWith(
        0,
        8,
        'test',
      );
    });

    it('should handle pagination correctly', async () => {
      const mockData = { locations: [mockLocation], totalCount: 20 };
      locationRepository.getLocations.mockResolvedValue(mockData);

      const result = await service.getLocations(3, 5, undefined, 'user');

      expect(result.page).toBe(3);
      expect(result.totalPages).toBe(4);
      expect(locationRepository.getLocations).toHaveBeenCalledWith(
        10,
        5,
        undefined,
      );
    });

    it('should handle empty search string', async () => {
      const mockData = { locations: [mockLocation], totalCount: 1 };
      locationRepository.getLocations.mockResolvedValue(mockData);

      const result = await service.getLocations(1, 8, '', 'user');

      expect(result).toBeDefined();
      expect(locationRepository.getLocations).toHaveBeenCalledWith(0, 8, '');
    });
  });

  describe('getLocationsForMap', () => {
    it('should return locations for map', async () => {
      const mockMapData = [
        { id: 1, name: 'Test Coworking', Location: mockLocation },
      ];
      locationRepository.getLocationsForMap.mockResolvedValue(mockMapData);

      const result = await service.getLocationsForMap('50,30,51,31', 'user');

      expect(result).toEqual(mockMapData);
      expect(locationRepository.getLocationsForMap).toHaveBeenCalledWith(
        '50,30,51,31',
      );
    });

    it('should handle undefined bounds', async () => {
      const mockMapData = [
        { id: 1, name: 'Test Coworking', Location: mockLocation },
      ];
      locationRepository.getLocationsForMap.mockResolvedValue(mockMapData);

      const result = await service.getLocationsForMap(undefined, 'user');

      expect(result).toEqual(mockMapData);
      expect(locationRepository.getLocationsForMap).toHaveBeenCalledWith(
        undefined,
      );
    });
  });

  describe('getCities', () => {
    it('should return cities', async () => {
      locationRepository.getCities.mockResolvedValue(mockCities);

      const result = await service.getCities('user');

      expect(result).toEqual(mockCities);
      expect(locationRepository.getCities).toHaveBeenCalled();
    });
  });

  describe('getLocationById', () => {
    it('should return location when found', async () => {
      locationRepository.getLocationById.mockResolvedValue(mockLocation);

      const result = await service.getLocationById(1, 'user');

      expect(result).toEqual(mockLocation);
      expect(locationRepository.getLocationById).toHaveBeenCalledWith(1);
    });

    it('should throw NotFoundException when location not found', async () => {
      locationRepository.getLocationById.mockResolvedValue(null);

      await expect(service.getLocationById(999, 'user')).rejects.toThrow(
        NotFoundException,
      );
    });
  });

  describe('getFreeLocations', () => {
    it('should return free locations including current location when not free', async () => {
      coworkingRepository.getCoworkingByIdWithLocation.mockResolvedValue(
        mockCoworkingWithLocation,
      );
      locationRepository.getFreeLocations.mockResolvedValue(mockFreeLocations);

      const result = await service.getFreeLocations(1, 'user');

      expect(result).toEqual([...mockFreeLocations, mockLocation]);
      expect(
        coworkingRepository.getCoworkingByIdWithLocation,
      ).toHaveBeenCalledWith(1);
      expect(locationRepository.getFreeLocations).toHaveBeenCalled();
    });

    it('should return only free locations when current location is free', async () => {
      coworkingRepository.getCoworkingByIdWithLocation.mockResolvedValue(
        mockCoworkingWithLocation,
      );
      locationRepository.getFreeLocations.mockResolvedValue([
        ...mockFreeLocations,
        mockLocation,
      ]);

      const result = await service.getFreeLocations(1, 'user');

      expect(result).toEqual([...mockFreeLocations, mockLocation]);
    });

    it('should throw NotFoundException when coworking not found', async () => {
      coworkingRepository.getCoworkingByIdWithLocation.mockResolvedValue(null);

      await expect(service.getFreeLocations(999, 'user')).rejects.toThrow(
        NotFoundException,
      );
    });
  });

  describe('getFreeLocationsForNew', () => {
    it('should return free locations for new coworking', async () => {
      locationRepository.getFreeLocations.mockResolvedValue(mockFreeLocations);

      const result = await service.getFreeLocationsForNew('user');

      expect(result).toEqual(mockFreeLocations);
      expect(locationRepository.getFreeLocations).toHaveBeenCalled();
    });
  });

  describe('createLocation', () => {
    const createDto: CreateLocationDto = {
      country: 'New Country',
      city: 'New City',
      street: 'New Street',
      addres: 'New Address',
      latitude: 40.0,
      longitude: 50.0,
    };

    it('should create location successfully', async () => {
      const createdLocation = { id: 2, ...createDto };
      locationRepository.getLocationByParams.mockResolvedValue(null);
      locationRepository.createLocation.mockResolvedValue(createdLocation);

      const result = await service.createLocation(createDto, 'administrator');

      expect(result).toEqual(createdLocation);
      expect(locationRepository.getLocationByParams).toHaveBeenCalledWith(
        createDto,
      );
      expect(locationRepository.createLocation).toHaveBeenCalledWith(createDto);
    });

    it('should throw ConflictException when location already exists', async () => {
      locationRepository.getLocationByParams.mockResolvedValue(mockLocation);

      await expect(service.createLocation(createDto, 'user')).rejects.toThrow(
        ConflictException,
      );
    });
  });

  describe('updateLocation', () => {
    const updateDto: UpdateLocationDto = {
      country: 'Updated Country',
      city: 'Updated City',
      street: 'Updated Street',
      addres: 'Updated Address',
      latitude: 60.0,
      longitude: 70.0,
    };

    it('should update location successfully', async () => {
      const updatedLocation = { id: 1, ...updateDto };
      locationRepository.getLocationById.mockResolvedValue(mockLocation);
      locationRepository.getLocationByParams.mockResolvedValue(null);
      locationRepository.updateLocation.mockResolvedValue(updatedLocation);

      const result = await service.updateLocation(
        1,
        updateDto,
        'administrator',
      );

      expect(result).toEqual(updatedLocation);
      expect(locationRepository.getLocationById).toHaveBeenCalledWith(1);
      expect(locationRepository.getLocationByParams).toHaveBeenCalledWith(
        updateDto,
      );
      expect(locationRepository.updateLocation).toHaveBeenCalledWith(
        1,
        updateDto,
      );
    });

    it('should throw NotFoundException when location not found', async () => {
      locationRepository.getLocationById.mockResolvedValue(null);

      await expect(
        service.updateLocation(999, updateDto, 'user'),
      ).rejects.toThrow(NotFoundException);
    });

    it('should throw ConflictException when duplicate location exists', async () => {
      const duplicateLocation = { id: 2, ...updateDto };
      locationRepository.getLocationById.mockResolvedValue(mockLocation);
      locationRepository.getLocationByParams.mockResolvedValue(
        duplicateLocation,
      );

      await expect(
        service.updateLocation(1, updateDto, 'user'),
      ).rejects.toThrow(ConflictException);
    });

    it('should allow update when duplicate is the same location', async () => {
      const sameLocation = { id: 1, ...updateDto };
      locationRepository.getLocationById.mockResolvedValue(mockLocation);
      locationRepository.getLocationByParams.mockResolvedValue(sameLocation);
      locationRepository.updateLocation.mockResolvedValue(sameLocation);

      const result = await service.updateLocation(
        1,
        updateDto,
        'administrator',
      );

      expect(result).toEqual(sameLocation);
    });
  });

  describe('deleteLocation', () => {
    it('should delete location successfully', async () => {
      locationRepository.getLocationById.mockResolvedValue(mockLocation);
      locationRepository.deleteLocation.mockResolvedValue(undefined);

      const result = await service.deleteLocation(1, 'administrator');

      expect(result).toEqual({ message: 'Адрес удалён' });
      expect(locationRepository.getLocationById).toHaveBeenCalledWith(1);
      expect(locationRepository.deleteLocation).toHaveBeenCalledWith(1);
    });

    it('should throw NotFoundException when location not found', async () => {
      locationRepository.getLocationById.mockResolvedValue(null);

      await expect(service.deleteLocation(999, 'user')).rejects.toThrow(
        NotFoundException,
      );
    });
  });

  describe('Edge cases', () => {
    it('should handle service errors gracefully', async () => {
      locationRepository.getLocationById.mockRejectedValue(
        new Error('Database error'),
      );

      await expect(service.getLocationById(1, 'user')).rejects.toThrow(
        'Database error',
      );
    });

    it('should handle invalid page and limit values', async () => {
      const mockData = { locations: [mockLocation], totalCount: 1 };
      locationRepository.getLocations.mockResolvedValue(mockData);

      const result = await service.getLocations(0, -5, 'test', 'user');

      expect(result.page).toBe(0);
      expect(result.totalPages).toBe(-0);
    });
  });
});
