import { Test, TestingModule } from '@nestjs/testing';
import { PropertyService } from '../../../src/properties/property.service';
import { PropertyRepository } from '../../../src/properties/property.repository';
import { FacilityTypeRepository } from '../../../src/facility-type/facility-type.repository';
import { NotFoundException } from '@nestjs/common';
import {
  CreatePropertyDto,
  UpdatePropertyDto,
} from '../../../src/dto/property.dto';
import { PinoLogger } from 'nestjs-pino';
import { MetricsService } from '../../../src/metrics/metrics.service';

const mockPropertyRepository = {
  getPropertiesByFacilityType: jest.fn(),
  getPropertyById: jest.fn(),
  createProperty: jest.fn(),
  updateProperty: jest.fn(),
  deleteProperty: jest.fn(),
};

const mockFacilityTypeRepository = {
  getTypeById: jest.fn(),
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

describe('PropertyService', () => {
  let service: PropertyService;
  let propertyRepository: jest.Mocked<typeof mockPropertyRepository>;
  let facilityTypeRepository: jest.Mocked<typeof mockFacilityTypeRepository>;
  let metricsService: jest.Mocked<typeof mockMetricsService>;
  let logger: jest.Mocked<typeof mockPinoLogger>;

  const mockProperty = {
    id: 1,
    name: 'Test Property',
    value: 'Test Value',
    facilityTypeId: 1,
  };

  const mockFacilityType = {
    id: 1,
    name: 'Test Facility Type',
  };

  const mockPropertiesList = [
    { id: 1, name: 'Property 1', value: 'Value 1', facilityTypeId: 1 },
    { id: 2, name: 'Property 2', value: 'Value 2', facilityTypeId: 1 },
  ];

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        PropertyService,
        {
          provide: PropertyRepository,
          useValue: mockPropertyRepository,
        },
        {
          provide: FacilityTypeRepository,
          useValue: mockFacilityTypeRepository,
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

    service = module.get<PropertyService>(PropertyService);
    propertyRepository = module.get(PropertyRepository);
    facilityTypeRepository = module.get(FacilityTypeRepository);
    metricsService = module.get(MetricsService);
    logger = module.get(PinoLogger);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('getPropertiesByFacilityType', () => {
    it('should return properties list when found', async () => {
      propertyRepository.getPropertiesByFacilityType.mockResolvedValue(
        mockPropertiesList,
      );

      const result = await service.getPropertiesByFacilityType(1, 'user');

      expect(result).toEqual(mockPropertiesList);
      expect(
        propertyRepository.getPropertiesByFacilityType,
      ).toHaveBeenCalledWith(1);
    });

    it('should return empty object when no properties found', async () => {
      propertyRepository.getPropertiesByFacilityType.mockResolvedValue([]);

      const result = await service.getPropertiesByFacilityType(1, 'user');

      expect(result).toEqual({});
      expect(
        propertyRepository.getPropertiesByFacilityType,
      ).toHaveBeenCalledWith(1);
    });

    it('should throw NotFoundException when facility type has no properties', async () => {
      propertyRepository.getPropertiesByFacilityType.mockResolvedValue(null);

      await expect(
        service.getPropertiesByFacilityType(999, 'user'),
      ).rejects.toThrow(NotFoundException);
    });
  });

  describe('getPropertyById', () => {
    it('should return property when found', async () => {
      propertyRepository.getPropertyById.mockResolvedValue(mockProperty);

      const result = await service.getPropertyById(1, 'user');

      expect(result).toEqual(mockProperty);
      expect(propertyRepository.getPropertyById).toHaveBeenCalledWith(1);
    });

    it('should throw NotFoundException when property not found', async () => {
      propertyRepository.getPropertyById.mockResolvedValue(null);

      await expect(service.getPropertyById(999, 'user')).rejects.toThrow(
        NotFoundException,
      );
    });
  });

  describe('createProperty', () => {
    const createDto: CreatePropertyDto = {
      name: 'New Property',
      value: 'New Value',
      facilityTypeId: 1,
    };

    it('should create property successfully', async () => {
      const createdProperty = { id: 2, ...createDto };
      facilityTypeRepository.getTypeById.mockResolvedValue(mockFacilityType);
      propertyRepository.createProperty.mockResolvedValue(createdProperty);

      const result = await service.createProperty(createDto, 'user');

      expect(result).toEqual(createdProperty);
      expect(facilityTypeRepository.getTypeById).toHaveBeenCalledWith(1);
      expect(propertyRepository.createProperty).toHaveBeenCalledWith(createDto);
    });

    it('should throw NotFoundException when facility type not found', async () => {
      facilityTypeRepository.getTypeById.mockResolvedValue(null);

      await expect(service.createProperty(createDto, 'user')).rejects.toThrow(
        NotFoundException,
      );
      expect(facilityTypeRepository.getTypeById).toHaveBeenCalledWith(1);
      expect(propertyRepository.createProperty).not.toHaveBeenCalled();
    });
  });

  describe('updateProperty', () => {
    const updateDto: UpdatePropertyDto = {
      name: 'Updated Property',
      value: 'Updated Value',
    };

    it('should update property successfully', async () => {
      const updatedProperty = { id: 1, ...updateDto, facilityTypeId: 1 };
      propertyRepository.getPropertyById.mockResolvedValue(mockProperty);
      propertyRepository.updateProperty.mockResolvedValue(updatedProperty);

      const result = await service.updateProperty(1, updateDto, 'user');

      expect(result).toEqual(updatedProperty);
      expect(propertyRepository.getPropertyById).toHaveBeenCalledWith(1);
      expect(propertyRepository.updateProperty).toHaveBeenCalledWith(
        1,
        updateDto,
      );
    });

    it('should throw NotFoundException when property not found', async () => {
      propertyRepository.getPropertyById.mockResolvedValue(null);

      await expect(
        service.updateProperty(999, updateDto, 'user'),
      ).rejects.toThrow(NotFoundException);
      expect(propertyRepository.updateProperty).not.toHaveBeenCalled();
    });

    it('should update property with partial data', async () => {
      const partialDto: UpdatePropertyDto = {
        name: 'Updated Name Only',
        value: '',
      };
      const updatedProperty = {
        ...mockProperty,
        name: 'Updated Name Only',
      };

      propertyRepository.getPropertyById.mockResolvedValue(mockProperty);
      propertyRepository.updateProperty.mockResolvedValue(updatedProperty);

      const result = await service.updateProperty(1, partialDto, 'user');

      expect(result.name).toBe('Updated Name Only');
    });
  });

  describe('deleteProperty', () => {
    it('should delete property successfully', async () => {
      propertyRepository.getPropertyById.mockResolvedValue(mockProperty);
      propertyRepository.deleteProperty.mockResolvedValue(undefined);

      const result = await service.deleteProperty(1, 'user');

      expect(result).toEqual({ message: 'Свойство удалено' });
      expect(propertyRepository.getPropertyById).toHaveBeenCalledWith(1);
      expect(propertyRepository.deleteProperty).toHaveBeenCalledWith(1);
    });

    it('should throw NotFoundException when property not found', async () => {
      propertyRepository.getPropertyById.mockResolvedValue(null);

      await expect(service.deleteProperty(999, 'user')).rejects.toThrow(
        NotFoundException,
      );
      expect(propertyRepository.deleteProperty).not.toHaveBeenCalled();
    });
  });

  describe('Edge cases', () => {
    it('should handle service errors gracefully', async () => {
      propertyRepository.getPropertyById.mockRejectedValue(
        new Error('Database error'),
      );

      await expect(service.getPropertyById(1, 'user')).rejects.toThrow(
        'Database error',
      );
    });

    it('should handle empty property name and value', async () => {
      const emptyProperty = {
        ...mockProperty,
        name: '',
        value: '',
      };
      propertyRepository.getPropertyById.mockResolvedValue(emptyProperty);

      const result = await service.getPropertyById(1, 'user');

      expect(result.name).toBe('');
      expect(result.value).toBe('');
    });

    it('should handle update with empty values', async () => {
      const emptyUpdateDto: UpdatePropertyDto = {
        name: '',
        value: '',
      };
      propertyRepository.getPropertyById.mockResolvedValue(mockProperty);
      propertyRepository.updateProperty.mockResolvedValue({
        ...mockProperty,
        ...emptyUpdateDto,
      });

      const result = await service.updateProperty(1, emptyUpdateDto, 'user');

      expect(result.name).toBe('');
      expect(result.value).toBe('');
    });
  });
});
