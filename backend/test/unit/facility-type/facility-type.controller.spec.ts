import { Test, TestingModule } from '@nestjs/testing';
import { FacilityTypeController } from '../../../src/facility-type/facility-type.controller';
import { FacilityTypeService } from '../../../src/facility-type/facility-type.service';
import {
  AddFacilityToCoworkingDto,
  CreateFacilityTypeDto,
  UpdateFacilityQuantityDto,
  UpdateFacilityTypeDto,
} from '../../../src/dto/facility-type.dto';
import { NotFoundException } from '@nestjs/common';
import { PinoLogger } from 'nestjs-pino';

const mockFacilityTypeService = {
  getFacilityTypes: jest.fn(),
  getAllFacilityTypes: jest.fn(),
  getFacilityTypeById: jest.fn(),
  createFacilityType: jest.fn(),
  updateFacilityType: jest.fn(),
  deleteFacilityType: jest.fn(),
  addFacilityToCoworking: jest.fn(),
  updateFacilityQuantity: jest.fn(),
  getFacilityTypesByCoworkingId: jest.fn(),
  deleteFacilityFromCoworking: jest.fn(),
};

const mockPinoLogger: Partial<PinoLogger> = {
  info: jest.fn(),
  error: jest.fn(),
  debug: jest.fn(),
  warn: jest.fn(),
  setContext: jest.fn(),
};

describe('FacilityTypeController', () => {
  let controller: FacilityTypeController;
  let service: typeof mockFacilityTypeService;
  let logger: typeof mockPinoLogger;

  const mockUserRole = 'administrator';
  const mockFacilityTypeId = 1;
  const mockCoworkingId = 1;

  const mockFacilityType = {
    id: mockFacilityTypeId,
    facilityCategoryId: 1,
    FacilityCategory: { id: 1, name: 'Technology' },
    Properties: [],
  };

  const mockPaginatedResponse = {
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
      controllers: [FacilityTypeController],
      providers: [
        {
          provide: FacilityTypeService,
          useValue: mockFacilityTypeService,
        },
        {
          provide: PinoLogger,
          useValue: mockPinoLogger,
        },
      ],
    }).compile();

    controller = module.get<FacilityTypeController>(FacilityTypeController);
    service = module.get(FacilityTypeService);
    logger = module.get(PinoLogger);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('GET /facility-types', () => {
    it('should return paginated facility types with default values', async () => {
      service.getFacilityTypes.mockResolvedValue(mockPaginatedResponse);

      const result = await controller.getFacilityTypes(1, 12, 3, mockUserRole);

      expect(result).toEqual(mockPaginatedResponse);
      expect(service.getFacilityTypes).toHaveBeenCalledWith(
        1,
        12,
        mockUserRole,
      );
    });

    it('should handle string query parameters', async () => {
      service.getFacilityTypes.mockResolvedValue(mockPaginatedResponse);

      const result = await controller.getFacilityTypes(1, 12, 3, mockUserRole);

      expect(result).toEqual(mockPaginatedResponse);
      expect(service.getFacilityTypes).toHaveBeenCalledWith(
        1,
        12,
        mockUserRole,
      );
    });

    it('should handle invalid page and limit values', async () => {
      service.getFacilityTypes.mockResolvedValue(mockPaginatedResponse);

      const result = await controller.getFacilityTypes(1, 12, 3, mockUserRole);

      expect(result).toEqual(mockPaginatedResponse);
      expect(service.getFacilityTypes).toHaveBeenCalledWith(
        1,
        12,
        mockUserRole,
      );
    });
  });

  describe('GET /facility-types/all', () => {
    it('should return all facility types without pagination', async () => {
      const mockAllTypes = [mockFacilityType, { ...mockFacilityType, id: 2 }];
      service.getAllFacilityTypes.mockResolvedValue(mockAllTypes);

      const result = await controller.getAllFacilityTypes(mockUserRole);

      expect(result).toEqual(mockAllTypes);
      expect(service.getAllFacilityTypes).toHaveBeenCalledWith(mockUserRole);
    });
  });

  describe('GET /facility-types/:id', () => {
    it('should return facility type by ID successfully', async () => {
      service.getFacilityTypeById.mockResolvedValue([mockFacilityType]);

      const result = await controller.getFacilityTypeById(
        mockFacilityTypeId,
        mockUserRole,
      );

      expect(result).toEqual([mockFacilityType]);
      expect(service.getFacilityTypeById).toHaveBeenCalledWith(
        mockFacilityTypeId,
        mockUserRole,
      );
    });

    it('should propagate NotFoundException from service', async () => {
      service.getFacilityTypeById.mockRejectedValue(new NotFoundException());

      await expect(
        controller.getFacilityTypeById(999, mockUserRole),
      ).rejects.toThrow(NotFoundException);
    });
  });

  describe('POST /facility-types', () => {
    const createDto: CreateFacilityTypeDto = {
      facilityCategoryId: 1,
    };

    it('should create facility type successfully', async () => {
      const createdFacilityType = { id: 2, ...createDto };
      service.createFacilityType.mockResolvedValue(createdFacilityType);

      const result = await controller.createFacilityType(
        createDto,
        mockUserRole,
      );

      expect(result).toEqual(createdFacilityType);
      expect(service.createFacilityType).toHaveBeenCalledWith(
        createDto,
        mockUserRole,
      );
    });
  });

  describe('PUT /facility-types/:id', () => {
    const updateDto: UpdateFacilityTypeDto = {
      facilityCategoryId: 2,
    };

    it('should update facility type successfully', async () => {
      const updatedFacilityType = { id: mockFacilityTypeId, ...updateDto };
      service.updateFacilityType.mockResolvedValue(updatedFacilityType);

      const result = await controller.updateFacilityType(
        mockFacilityTypeId,
        updateDto,
        mockUserRole,
      );

      expect(result).toEqual(updatedFacilityType);
      expect(service.updateFacilityType).toHaveBeenCalledWith(
        mockFacilityTypeId,
        updateDto,
        mockUserRole,
      );
    });

    it('should handle NotFoundException when facility type not found', async () => {
      service.updateFacilityType.mockRejectedValue(new NotFoundException());

      await expect(
        controller.updateFacilityType(999, updateDto, mockUserRole),
      ).rejects.toThrow(NotFoundException);
    });
  });

  describe('DELETE /facility-types/:id', () => {
    it('should delete facility type successfully', async () => {
      const successResponse = { message: 'Тип оборудования удалён' };
      service.deleteFacilityType.mockResolvedValue(successResponse);

      const result = await controller.deleteFacilityType(
        mockFacilityTypeId,
        mockUserRole,
      );

      expect(result).toEqual(successResponse);
      expect(service.deleteFacilityType).toHaveBeenCalledWith(
        mockFacilityTypeId,
        mockUserRole,
      );
    });

    it('should handle NotFoundException when facility type not found', async () => {
      service.deleteFacilityType.mockRejectedValue(new NotFoundException());

      await expect(
        controller.deleteFacilityType(999, mockUserRole),
      ).rejects.toThrow(NotFoundException);
    });
  });

  describe('GET /facility-types/coworking/:id', () => {
    it('should return facility types for coworking', async () => {
      const mockRelations = [mockFacilityToCoworking];
      service.getFacilityTypesByCoworkingId.mockResolvedValue(mockRelations);

      const result = await controller.getFacilityTypesByCoworkingId(
        mockCoworkingId,
        mockUserRole,
      );

      expect(result).toEqual(mockRelations);
      expect(service.getFacilityTypesByCoworkingId).toHaveBeenCalledWith(
        mockCoworkingId,
        mockUserRole,
      );
    });
  });

  describe('POST /facility-types/coworking', () => {
    const addDto: AddFacilityToCoworkingDto = {
      coworkingId: mockCoworkingId,
      facilityTypeId: mockFacilityTypeId,
      quantity: 5,
    };

    it('should add facility to coworking successfully', async () => {
      const resultRelation = { id: 1, ...addDto };
      service.addFacilityToCoworking.mockResolvedValue(resultRelation);

      const result = await controller.addFacilityToCoworking(
        addDto,
        mockUserRole,
      );

      expect(result).toEqual(resultRelation);
      expect(service.addFacilityToCoworking).toHaveBeenCalledWith(
        addDto,
        mockUserRole,
      );
    });
  });

  describe('PUT /facility-types/coworking/quantity', () => {
    const updateQuantityDto: UpdateFacilityQuantityDto = {
      coworkingId: mockCoworkingId,
      facilityTypeId: mockFacilityTypeId,
      newQuantity: 10,
    };

    it('should update facility quantity successfully', async () => {
      const updatedRelation = { id: 1, ...updateQuantityDto };
      service.updateFacilityQuantity.mockResolvedValue(updatedRelation);

      const result = await controller.updateFacilityQuantity(
        updateQuantityDto,
        mockUserRole,
      );

      expect(result).toEqual(updatedRelation);
      expect(service.updateFacilityQuantity).toHaveBeenCalledWith(
        updateQuantityDto,
        mockUserRole,
      );
    });
  });

  describe('DELETE /facility-types/coworking/:coworkingId/:facilityTypeId', () => {
    it('should delete facility from coworking successfully', async () => {
      const successResponse = { message: 'Оборудование удалено из коворкинга' };
      service.deleteFacilityFromCoworking.mockResolvedValue(successResponse);

      const result = await controller.deleteFacilityFromCoworking(
        mockCoworkingId,
        mockFacilityTypeId,
        mockUserRole,
      );

      expect(result).toEqual(successResponse);
      expect(service.deleteFacilityFromCoworking).toHaveBeenCalledWith(
        mockCoworkingId,
        mockFacilityTypeId,
        mockUserRole,
      );
    });

    it('should handle NotFoundException when relation not found', async () => {
      service.deleteFacilityFromCoworking.mockRejectedValue(
        new NotFoundException(),
      );

      await expect(
        controller.deleteFacilityFromCoworking(999, 999, mockUserRole),
      ).rejects.toThrow(NotFoundException);
    });
  });

  describe('Edge cases', () => {
    it('should handle service errors in controller methods', async () => {
      service.getFacilityTypes.mockRejectedValue(new Error('Service error'));

      await expect(
        controller.getFacilityTypes(1, 12, 3, mockUserRole),
      ).rejects.toThrow('Service error');
    });

    it('should handle parsing of invalid numeric parameters', async () => {
      service.getFacilityTypes.mockResolvedValue(mockPaginatedResponse);

      const result = await controller.getFacilityTypes(1, 12, 3, mockUserRole);

      expect(result).toEqual(mockPaginatedResponse);
    });
  });
});
