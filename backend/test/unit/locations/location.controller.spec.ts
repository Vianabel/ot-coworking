import { Test, TestingModule } from '@nestjs/testing';
import { LocationController } from '../../../src/locations/location.controller';
import { LocationService } from '../../../src/locations/location.service';
import {
  CreateLocationDto,
  UpdateLocationDto,
} from '../../../src/dto/location.dto';
import { ConflictException, NotFoundException } from '@nestjs/common';
import { PinoLogger } from 'nestjs-pino';

const mockLocationService = {
  getLocations: jest.fn(),
  getLocationsForMap: jest.fn(),
  getCities: jest.fn(),
  getLocationById: jest.fn(),
  getFreeLocations: jest.fn(),
  getFreeLocationsForNew: jest.fn(),
  createLocation: jest.fn(),
  updateLocation: jest.fn(),
  deleteLocation: jest.fn(),
};

const mockPinoLogger: Partial<PinoLogger> = {
  info: jest.fn(),
  error: jest.fn(),
  debug: jest.fn(),
  warn: jest.fn(),
  setContext: jest.fn(),
};

describe('LocationController', () => {
  let controller: LocationController;
  let service: typeof mockLocationService;
  let logger: typeof mockPinoLogger;

  const mockLocation = {
    id: 1,
    country: 'Test Country',
    city: 'Test City',
    street: 'Test Street',
    addres: 'Test Address',
    latitude: 50.0,
    longitude: 30.0,
  };

  const mockPaginatedResponse = {
    data: [mockLocation],
    total: 1,
    page: 1,
    totalPages: 1,
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [LocationController],
      providers: [
        {
          provide: LocationService,
          useValue: mockLocationService,
        },
        {
          provide: PinoLogger,
          useValue: mockPinoLogger,
        },
      ],
    }).compile();

    controller = module.get<LocationController>(LocationController);
    service = module.get(LocationService);
    logger = module.get(PinoLogger);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('GET /locations', () => {
    it('should return paginated locations with search', async () => {
      service.getLocations.mockResolvedValue(mockPaginatedResponse);

      const result = await controller.getLocations(2, 5, 'test', 'user');

      expect(result).toEqual(mockPaginatedResponse);
      expect(service.getLocations).toHaveBeenCalledWith(2, 5, 'test', 'user');
    });

    it('should handle default parameters', async () => {
      service.getLocations.mockResolvedValue(mockPaginatedResponse);

      const result = await controller.getLocations(
        undefined,
        undefined,
        undefined,
        'user',
      );

      expect(result).toEqual(mockPaginatedResponse);
      expect(service.getLocations).toHaveBeenCalledWith(
        1,
        8,
        undefined,
        'user',
      );
    });

    it('should handle invalid page and limit values', async () => {
      service.getLocations.mockResolvedValue(mockPaginatedResponse);

      const result = await controller.getLocations(
        'invalid' as any,
        'invalid' as any,
        'test',
        'user',
      );

      expect(result).toEqual(mockPaginatedResponse);
    });
  });

  describe('GET /locations/map', () => {
    it('should return locations for map with bounds', async () => {
      const mockMapData = [
        { id: 1, name: 'Test Coworking', Location: mockLocation },
      ];
      service.getLocationsForMap.mockResolvedValue(mockMapData);

      const result = await controller.getLocationsForMap('50,30,51,31', 'user');

      expect(result).toEqual(mockMapData);
      expect(service.getLocationsForMap).toHaveBeenCalledWith(
        '50,30,51,31',
        'user',
      );
    });

    it('should handle undefined bounds', async () => {
      const mockMapData = [
        { id: 1, name: 'Test Coworking', Location: mockLocation },
      ];
      service.getLocationsForMap.mockResolvedValue(mockMapData);

      const result = await controller.getLocationsForMap(undefined, 'user');

      expect(result).toEqual(mockMapData);
      expect(service.getLocationsForMap).toHaveBeenCalledWith(
        undefined,
        'user',
      );
    });
  });

  describe('GET /locations/cities', () => {
    it('should return cities', async () => {
      const mockCities = [{ city: 'City 1' }, { city: 'City 2' }];
      service.getCities.mockResolvedValue(mockCities);

      const result = await controller.getCities('user');

      expect(result).toEqual(mockCities);
      expect(service.getCities).toHaveBeenCalledWith('user');
    });
  });

  describe('GET /locations/free/:coworkingId', () => {
    it('should return free locations for coworking', async () => {
      const mockFreeLocations = [
        { id: 2, city: 'Free City', street: 'Free Street' },
      ];
      service.getFreeLocations.mockResolvedValue(mockFreeLocations);

      const result = await controller.getFreeLocations(1, 'user');

      expect(result).toEqual(mockFreeLocations);
      expect(service.getFreeLocations).toHaveBeenCalledWith(1, 'user');
    });

    it('should propagate NotFoundException from service', async () => {
      service.getFreeLocations.mockRejectedValue(new NotFoundException());

      await expect(controller.getFreeLocations(999, 'user')).rejects.toThrow(
        NotFoundException,
      );
    });
  });

  describe('GET /locations/free-new', () => {
    it('should return free locations for new coworking', async () => {
      const mockFreeLocations = [
        { id: 2, city: 'Free City', street: 'Free Street' },
      ];
      service.getFreeLocationsForNew.mockResolvedValue(mockFreeLocations);

      const result = await controller.getFreeLocationsForNew('user');

      expect(result).toEqual(mockFreeLocations);
      expect(service.getFreeLocationsForNew).toHaveBeenCalledWith('user');
    });
  });

  describe('GET /locations/:id', () => {
    it('should return location by ID successfully', async () => {
      service.getLocationById.mockResolvedValue(mockLocation);

      const result = await controller.getLocationById(1, 'user');

      expect(result).toEqual(mockLocation);
      expect(service.getLocationById).toHaveBeenCalledWith(1, 'user');
    });

    it('should propagate NotFoundException from service', async () => {
      service.getLocationById.mockRejectedValue(new NotFoundException());

      await expect(controller.getLocationById(999, 'user')).rejects.toThrow(
        NotFoundException,
      );
    });
  });

  describe('POST /locations', () => {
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
      service.createLocation.mockResolvedValue(createdLocation);

      const result = await controller.createLocation(
        createDto,
        'administrator',
      );

      expect(result).toEqual(createdLocation);
      expect(service.createLocation).toHaveBeenCalledWith(
        createDto,
        'administrator',
      );
    });

    it('should handle ConflictException when location already exists', async () => {
      service.createLocation.mockRejectedValue(new ConflictException());

      await expect(
        controller.createLocation(createDto, 'user'),
      ).rejects.toThrow(ConflictException);
    });
  });

  describe('PUT /locations/:id', () => {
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
      service.updateLocation.mockResolvedValue(updatedLocation);

      const result = await controller.updateLocation(
        1,
        updateDto,
        'administrator',
      );

      expect(result).toEqual(updatedLocation);
      expect(service.updateLocation).toHaveBeenCalledWith(
        1,
        updateDto,
        'administrator',
      );
    });

    it('should handle NotFoundException when location not found', async () => {
      service.updateLocation.mockRejectedValue(new NotFoundException());

      await expect(
        controller.updateLocation(999, updateDto, 'user'),
      ).rejects.toThrow(NotFoundException);
    });

    it('should handle ConflictException when duplicate location exists', async () => {
      service.updateLocation.mockRejectedValue(new ConflictException());

      await expect(
        controller.updateLocation(1, updateDto, 'user'),
      ).rejects.toThrow(ConflictException);
    });
  });

  describe('DELETE /locations/:id', () => {
    it('should delete location successfully', async () => {
      const successResponse = { message: 'Адрес удалён' };
      service.deleteLocation.mockResolvedValue(successResponse);

      const result = await controller.deleteLocation(1, 'administrator');

      expect(result).toEqual(successResponse);
      expect(service.deleteLocation).toHaveBeenCalledWith(1, 'administrator');
    });

    it('should handle NotFoundException when location not found', async () => {
      service.deleteLocation.mockRejectedValue(new NotFoundException());

      await expect(controller.deleteLocation(999, 'user')).rejects.toThrow(
        NotFoundException,
      );
    });
  });

  describe('Edge cases', () => {
    it('should handle query parameters with special characters', async () => {
      service.getLocations.mockResolvedValue(mockPaginatedResponse);

      const result = await controller.getLocations(
        1,
        8,
        'test@city#123',
        'user',
      );

      expect(result).toEqual(mockPaginatedResponse);
      expect(service.getLocations).toHaveBeenCalledWith(
        1,
        8,
        'test@city#123',
        'user',
      );
    });
  });
});
