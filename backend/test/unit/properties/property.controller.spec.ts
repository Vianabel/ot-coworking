import { Test, TestingModule } from '@nestjs/testing';
import { PropertyController } from '../../../src/properties/property.controller';
import { PropertyService } from '../../../src/properties/property.service';
import {
  CreatePropertyDto,
  UpdatePropertyDto,
} from '../../../src/dto/property.dto';
import { NotFoundException } from '@nestjs/common';
import { PinoLogger } from 'nestjs-pino';

const mockPropertyService = {
  getPropertiesByFacilityType: jest.fn(),
  getPropertyById: jest.fn(),
  createProperty: jest.fn(),
  updateProperty: jest.fn(),
  deleteProperty: jest.fn(),
};

const mockPinoLogger: Partial<PinoLogger> = {
  info: jest.fn(),
  error: jest.fn(),
  debug: jest.fn(),
  warn: jest.fn(),
  setContext: jest.fn(),
};

describe('PropertyController', () => {
  let controller: PropertyController;
  let service: typeof mockPropertyService;
  let logger: typeof mockPinoLogger;

  const mockProperty = {
    id: 1,
    name: 'Test Property',
    value: 'Test Value',
    facilityTypeId: 1,
  };

  const mockPropertiesList = [
    { id: 1, name: 'Property 1', value: 'Value 1', facilityTypeId: 1 },
    { id: 2, name: 'Property 2', value: 'Value 2', facilityTypeId: 1 },
  ];

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [PropertyController],
      providers: [
        {
          provide: PropertyService,
          useValue: mockPropertyService,
        },
        {
          provide: PinoLogger,
          useValue: mockPinoLogger,
        },
      ],
    }).compile();

    controller = module.get<PropertyController>(PropertyController);
    service = module.get(PropertyService);
    logger = module.get(PinoLogger);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('GET /properties/:id', () => {
    it('should return properties by facility type ID', async () => {
      service.getPropertiesByFacilityType.mockResolvedValue(mockPropertiesList);

      const result = await controller.getPropertiesByFacilityType(1, 'user');

      expect(result).toEqual(mockPropertiesList);
      expect(service.getPropertiesByFacilityType).toHaveBeenCalledWith(
        1,
        'user',
      );
    });

    it('should return empty object when no properties found', async () => {
      service.getPropertiesByFacilityType.mockResolvedValue({});

      const result = await controller.getPropertiesByFacilityType(1, 'user');

      expect(result).toEqual({});
    });

    it('should propagate NotFoundException from service', async () => {
      service.getPropertiesByFacilityType.mockRejectedValue(
        new NotFoundException(),
      );

      await expect(
        controller.getPropertiesByFacilityType(999, 'user'),
      ).rejects.toThrow(NotFoundException);
    });
  });

  describe('GET /properties/item/:id', () => {
    it('should return property by ID successfully', async () => {
      service.getPropertyById.mockResolvedValue(mockProperty);

      const result = await controller.getPropertyById(1, 'user');

      expect(result).toEqual(mockProperty);
      expect(service.getPropertyById).toHaveBeenCalledWith(1, 'user');
    });

    it('should propagate NotFoundException from service', async () => {
      service.getPropertyById.mockRejectedValue(new NotFoundException());

      await expect(controller.getPropertyById(999, 'user')).rejects.toThrow(
        NotFoundException,
      );
    });
  });

  describe('POST /properties', () => {
    const createDto: CreatePropertyDto = {
      name: 'New Property',
      value: 'New Value',
      facilityTypeId: 1,
    };

    it('should create property successfully', async () => {
      const createdProperty = { id: 2, ...createDto };
      service.createProperty.mockResolvedValue(createdProperty);

      const result = await controller.createProperty(createDto, 'user');

      expect(result).toEqual(createdProperty);
      expect(service.createProperty).toHaveBeenCalledWith(createDto, 'user');
    });

    it('should propagate NotFoundException from service', async () => {
      service.createProperty.mockRejectedValue(new NotFoundException());

      await expect(
        controller.createProperty(createDto, 'user'),
      ).rejects.toThrow(NotFoundException);
    });

    it('should handle property with empty name and value', async () => {
      const emptyDto: CreatePropertyDto = {
        name: '',
        value: '',
        facilityTypeId: 1,
      };
      const createdProperty = { id: 2, ...emptyDto };
      service.createProperty.mockResolvedValue(createdProperty);

      const result = await controller.createProperty(emptyDto, 'user');

      expect(result.name).toBe('');
      expect(result.value).toBe('');
    });
  });

  describe('PUT /properties/:id', () => {
    const updateDto: UpdatePropertyDto = {
      name: 'Updated Property',
      value: 'Updated Value',
    };

    it('should update property successfully', async () => {
      const updatedProperty = { id: 1, ...updateDto, facilityTypeId: 1 };
      service.updateProperty.mockResolvedValue(updatedProperty);

      const result = await controller.updateProperty(1, updateDto, 'user');

      expect(result).toEqual(updatedProperty);
      expect(service.updateProperty).toHaveBeenCalledWith(1, updateDto, 'user');
    });

    it('should propagate NotFoundException from service', async () => {
      service.updateProperty.mockRejectedValue(new NotFoundException());

      await expect(
        controller.updateProperty(999, updateDto, 'user'),
      ).rejects.toThrow(NotFoundException);
    });

    it('should handle partial update', async () => {
      const partialDto: UpdatePropertyDto = {
        name: 'Updated Name Only',
        value: '',
      };
      const updatedProperty = {
        id: 1,
        name: 'Updated Name Only',
        value: 'Test Value',
        facilityTypeId: 1,
      };
      service.updateProperty.mockResolvedValue(updatedProperty);

      const result = await controller.updateProperty(1, partialDto, 'user');

      expect(result.name).toBe('Updated Name Only');
      expect(result.value).toBe('Test Value');
    });
  });

  describe('DELETE /properties/:id', () => {
    it('should delete property successfully', async () => {
      const successResponse = { message: 'Свойство удалено' };
      service.deleteProperty.mockResolvedValue(successResponse);

      const result = await controller.deleteProperty(1, 'user');

      expect(result).toEqual(successResponse);
      expect(service.deleteProperty).toHaveBeenCalledWith(1, 'user');
    });

    it('should propagate NotFoundException from service', async () => {
      service.deleteProperty.mockRejectedValue(new NotFoundException());

      await expect(controller.deleteProperty(999, 'user')).rejects.toThrow(
        NotFoundException,
      );
    });
  });

  describe('Edge cases', () => {
    it('should handle different user roles', async () => {
      service.getPropertiesByFacilityType.mockResolvedValue(mockPropertiesList);

      const result = await controller.getPropertiesByFacilityType(
        1,
        'administrator',
      );

      expect(result).toEqual(mockPropertiesList);
      expect(service.getPropertiesByFacilityType).toHaveBeenCalledWith(
        1,
        'administrator',
      );
    });

    it('should handle invalid facility type ID in path parameter', async () => {
      service.getPropertiesByFacilityType.mockResolvedValue([]);

      const result = await controller.getPropertiesByFacilityType(0, 'user');

      expect(result).toEqual([]);
    });
  });
});
