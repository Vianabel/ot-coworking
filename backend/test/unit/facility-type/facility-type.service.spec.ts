import { Test, TestingModule } from '@nestjs/testing';
import { FacilityTypeService } from '../../../src/facility-type/facility-type.service';
import { FacilityTypeRepository } from '../../../src/facility-type/facility-type.repository';
import { NotFoundException } from '@nestjs/common';
import {
  AddFacilityToCoworkingDto,
  CreateFacilityTypeDto,
  UpdateFacilityQuantityDto,
  UpdateFacilityTypeDto,
} from '../../../src/dto/facility-type.dto';
import { PinoLogger } from 'nestjs-pino';
import { MetricsService } from '../../../src/metrics/metrics.service';

const mockFacilityTypeRepository = {
  getFacilityTypesWithPagination: jest.fn(),
  getAllFacilityTypes: jest.fn(),
  getFacilityTypeById: jest.fn(),
  getTypeById: jest.fn(),
  findUnique: jest.fn(),
  createFacilityType: jest.fn(),
  updateFacilityType: jest.fn(),
  deleteFacilityType: jest.fn(),
  addFacilityToCoworking: jest.fn(),
  updateFacilityQuantity: jest.fn(),
  getByCoworkingId: jest.fn(),
  findRelationWithCoworking: jest.fn(),
  deleteFacilityFromCoworking: jest.fn(),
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

describe('FacilityTypeService', () => {
  let service: FacilityTypeService;
  let facilityTypeRepository: jest.Mocked<typeof mockFacilityTypeRepository>;
  let metricsService: jest.Mocked<typeof mockMetricsService>;
  let logger: jest.Mocked<typeof mockPinoLogger>;

  const mockUserRole = 'administrator';
  const mockFacilityTypeId = 1;
  const mockCoworkingId = 1;
  const mockFacilityCategoryId = 1;

  const mockFacilityType = {
    id: mockFacilityTypeId,
    facilityCategoryId: mockFacilityCategoryId,
    FacilityCategory: {
      id: mockFacilityCategoryId,
      name: 'Technology',
    },
    Properties: [{ id: 1, name: 'Wifi Speed', value: '100 Mbps' }],
  };

  const mockPaginatedResult = {
    data: [mockFacilityType],
    total: 1,
    page: 1,
    totalPages: 1,
  };

  const mockFacilityToCoworking = {
    id: 1,
    coworkingId: mockCoworkingId,
    facilityTypeId: mockFacilityTypeId,
    quantity: 5,
    FacilityType: mockFacilityType,
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        FacilityTypeService,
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

    service = module.get<FacilityTypeService>(FacilityTypeService);
    facilityTypeRepository = module.get(FacilityTypeRepository);
    metricsService = module.get(MetricsService);
    logger = module.get(PinoLogger);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('getFacilityTypes', () => {
    it('should return paginated facility types', async () => {
      facilityTypeRepository.getFacilityTypesWithPagination.mockResolvedValue({
        facilityTypes: [mockFacilityType],
        total: 1,
      });

      const result = await service.getFacilityTypes(1, 12, mockUserRole);

      expect(result).toEqual(mockPaginatedResult);
      expect(
        facilityTypeRepository.getFacilityTypesWithPagination,
      ).toHaveBeenCalledWith(0, 12, undefined);
    });

    it('should return paginated facility types with category filter', async () => {
      facilityTypeRepository.getFacilityTypesWithPagination.mockResolvedValue({
        facilityTypes: [mockFacilityType],
        total: 1,
      });

      const result = await service.getFacilityTypes(1, 12, mockUserRole, 3);

      expect(result).toEqual(mockPaginatedResult);
      expect(
        facilityTypeRepository.getFacilityTypesWithPagination,
      ).toHaveBeenCalledWith(0, 12, 3);
    });

    it('should handle invalid page and limit values', async () => {
      facilityTypeRepository.getFacilityTypesWithPagination.mockResolvedValue({
        facilityTypes: [mockFacilityType],
        total: 1,
      });

      const result = await service.getFacilityTypes(0, 0, mockUserRole);

      expect(result.page).toBe(1);
      expect(result.totalPages).toBe(1);
    });
  });

  describe('getAllFacilityTypes', () => {
    it('should return all facility types without pagination', async () => {
      const mockAllTypes = [mockFacilityType, { ...mockFacilityType, id: 2 }];
      facilityTypeRepository.getAllFacilityTypes.mockResolvedValue(
        mockAllTypes,
      );

      const result = await service.getAllFacilityTypes(mockUserRole);

      expect(result).toEqual(mockAllTypes);
      expect(facilityTypeRepository.getAllFacilityTypes).toHaveBeenCalled();
    });
  });

  describe('getFacilityTypeById', () => {
    it('should return facility type when found', async () => {
      facilityTypeRepository.getFacilityTypeById.mockResolvedValue([
        mockFacilityType,
      ]);

      const result = await service.getFacilityTypeById(
        mockFacilityTypeId,
        mockUserRole,
      );

      expect(result).toEqual([mockFacilityType]);
      expect(facilityTypeRepository.getFacilityTypeById).toHaveBeenCalledWith(
        mockFacilityTypeId,
      );
    });
  });

  describe('createFacilityType', () => {
    const createDto: CreateFacilityTypeDto = {
      facilityCategoryId: mockFacilityCategoryId,
    };

    it('should create facility type successfully', async () => {
      const createdFacilityType = { id: 2, ...createDto };
      facilityTypeRepository.findUnique.mockResolvedValue({
        id: mockFacilityCategoryId,
        name: 'Test Category',
      });
      facilityTypeRepository.createFacilityType.mockResolvedValue(
        createdFacilityType,
      );

      const result = await service.createFacilityType(createDto, mockUserRole);

      expect(result).toEqual(createdFacilityType);
      expect(facilityTypeRepository.findUnique).toHaveBeenCalledWith(
        mockFacilityCategoryId,
      );
      expect(facilityTypeRepository.createFacilityType).toHaveBeenCalledWith(
        mockFacilityCategoryId,
      );
    });

    it('should throw NotFoundException when facility category not found', async () => {
      facilityTypeRepository.findUnique.mockResolvedValue(null);

      await expect(
        service.createFacilityType(createDto, mockUserRole),
      ).rejects.toThrow(NotFoundException);
    });
  });

  describe('updateFacilityType', () => {
    const updateDto: UpdateFacilityTypeDto = {
      facilityCategoryId: 2,
    };

    it('should update facility type successfully', async () => {
      const updatedFacilityType = { id: mockFacilityTypeId, ...updateDto };
      facilityTypeRepository.getTypeById.mockResolvedValue(mockFacilityType);
      facilityTypeRepository.updateFacilityType.mockResolvedValue(
        updatedFacilityType,
      );

      const result = await service.updateFacilityType(
        mockFacilityTypeId,
        updateDto,
        mockUserRole,
      );

      expect(result).toEqual(updatedFacilityType);
      expect(facilityTypeRepository.getTypeById).toHaveBeenCalledWith(
        mockFacilityTypeId,
      );
      expect(facilityTypeRepository.updateFacilityType).toHaveBeenCalledWith(
        mockFacilityTypeId,
        updateDto.facilityCategoryId,
      );
    });

    it('should throw NotFoundException when facility type not found for update', async () => {
      facilityTypeRepository.getTypeById.mockResolvedValue(null);

      await expect(
        service.updateFacilityType(999, updateDto, mockUserRole),
      ).rejects.toThrow(NotFoundException);
    });
  });

  describe('deleteFacilityType', () => {
    it('should delete facility type successfully', async () => {
      facilityTypeRepository.getTypeById.mockResolvedValue(mockFacilityType);
      facilityTypeRepository.deleteFacilityType.mockResolvedValue(undefined);

      const result = await service.deleteFacilityType(
        mockFacilityTypeId,
        mockUserRole,
      );

      expect(result).toEqual({ message: 'Тип оборудования удалён' });
      expect(facilityTypeRepository.getTypeById).toHaveBeenCalledWith(
        mockFacilityTypeId,
      );
      expect(facilityTypeRepository.deleteFacilityType).toHaveBeenCalledWith(
        mockFacilityTypeId,
      );
    });

    it('should throw NotFoundException when facility type not found for deletion', async () => {
      facilityTypeRepository.getTypeById.mockResolvedValue(null);

      await expect(
        service.deleteFacilityType(999, mockUserRole),
      ).rejects.toThrow(NotFoundException);
    });
  });

  describe('addFacilityToCoworking', () => {
    const addDto: AddFacilityToCoworkingDto = {
      coworkingId: mockCoworkingId,
      facilityTypeId: mockFacilityTypeId,
      quantity: 5,
    };

    it('should add facility to coworking successfully', async () => {
      const resultRelation = { id: 1, ...addDto };
      facilityTypeRepository.addFacilityToCoworking.mockResolvedValue(
        resultRelation,
      );

      const result = await service.addFacilityToCoworking(addDto, mockUserRole);

      expect(result).toEqual(resultRelation);
      expect(
        facilityTypeRepository.addFacilityToCoworking,
      ).toHaveBeenCalledWith(addDto);
    });
  });

  describe('updateFacilityQuantity', () => {
    const updateQuantityDto: UpdateFacilityQuantityDto = {
      coworkingId: mockCoworkingId,
      facilityTypeId: mockFacilityTypeId,
      newQuantity: 10,
    };

    it('should update facility quantity successfully', async () => {
      const updatedRelation = { id: 1, ...updateQuantityDto };
      facilityTypeRepository.updateFacilityQuantity.mockResolvedValue(
        updatedRelation,
      );

      const result = await service.updateFacilityQuantity(
        updateQuantityDto,
        mockUserRole,
      );

      expect(result).toEqual(updatedRelation);
      expect(
        facilityTypeRepository.updateFacilityQuantity,
      ).toHaveBeenCalledWith(updateQuantityDto);
    });
  });

  describe('getFacilityTypesByCoworkingId', () => {
    it('should return facility types for coworking', async () => {
      const mockRelations = [mockFacilityToCoworking];
      facilityTypeRepository.getByCoworkingId.mockResolvedValue(mockRelations);

      const result = await service.getFacilityTypesByCoworkingId(
        mockCoworkingId,
        mockUserRole,
      );

      expect(result).toEqual(mockRelations);
      expect(facilityTypeRepository.getByCoworkingId).toHaveBeenCalledWith(
        mockCoworkingId,
      );
    });

    it('should return empty array when no facilities for coworking', async () => {
      facilityTypeRepository.getByCoworkingId.mockResolvedValue([]);

      const result = await service.getFacilityTypesByCoworkingId(
        999,
        mockUserRole,
      );

      expect(result).toEqual([]);
    });
  });

  describe('deleteFacilityFromCoworking', () => {
    it('should delete facility from coworking successfully', async () => {
      const mockRelation = {
        id: 1,
        coworkingId: mockCoworkingId,
        facilityTypeId: mockFacilityTypeId,
      };
      facilityTypeRepository.findRelationWithCoworking.mockResolvedValue(
        mockRelation,
      );
      facilityTypeRepository.deleteFacilityFromCoworking.mockResolvedValue(
        undefined,
      );

      const result = await service.deleteFacilityFromCoworking(
        mockCoworkingId,
        mockFacilityTypeId,
        mockUserRole,
      );

      expect(result).toEqual({ message: 'Оборудование удалено из коворкинга' });
      expect(
        facilityTypeRepository.findRelationWithCoworking,
      ).toHaveBeenCalledWith(mockCoworkingId, mockFacilityTypeId);
      expect(
        facilityTypeRepository.deleteFacilityFromCoworking,
      ).toHaveBeenCalledWith(mockRelation.id);
    });

    it('should throw NotFoundException when relation not found', async () => {
      facilityTypeRepository.findRelationWithCoworking.mockResolvedValue(null);

      await expect(
        service.deleteFacilityFromCoworking(
          mockCoworkingId,
          mockFacilityTypeId,
          mockUserRole,
        ),
      ).rejects.toThrow(NotFoundException);
    });
  });

  describe('Edge cases', () => {
    it('should handle repository errors gracefully', async () => {
      facilityTypeRepository.getFacilityTypeById.mockRejectedValue(
        new Error('Database error'),
      );

      await expect(
        service.getFacilityTypeById(1, mockUserRole),
      ).rejects.toThrow('Database error');
    });

    it('should handle zero quantity in updateFacilityQuantity', async () => {
      const zeroQuantityDto: UpdateFacilityQuantityDto = {
        coworkingId: mockCoworkingId,
        facilityTypeId: mockFacilityTypeId,
        newQuantity: 0,
      };

      facilityTypeRepository.updateFacilityQuantity.mockResolvedValue({
        id: 1,
      });

      await service.updateFacilityQuantity(zeroQuantityDto, mockUserRole);

      expect(
        facilityTypeRepository.updateFacilityQuantity,
      ).toHaveBeenCalledWith(zeroQuantityDto);
    });
  });
});
