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
  getFacilityTypesByCoworkingId: jest.fn(),
  addFacilityToCoworking: jest.fn(),
  updateFacilityQuantity: jest.fn(),
  deleteFacilityFromCoworking: jest.fn(),
};

const mockPinoLogger = {
  setContext: jest.fn(),
  info: jest.fn(),
  debug: jest.fn(),
  warn: jest.fn(),
  error: jest.fn(),
};

describe('FacilityTypeController', () => {
  let controller: FacilityTypeController;
  let service: typeof mockFacilityTypeService;

  const mockUserRole = 'administrator';
  const mockFacilityTypeId = 1;

  const mockFacilityType = {
    id: mockFacilityTypeId,
    facilityCategoryId: 1,
  };

  const mockPaginatedResponse = {
    data: [mockFacilityType],
    total: 1,
    page: 1,
    totalPages: 1,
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
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('GET /facility-types', () => {
    it('should return paginated facility types with default values', async () => {
      service.getFacilityTypes.mockResolvedValue(mockPaginatedResponse);

      const result = await controller.getFacilityTypes(
        1,
        12,
        undefined,
        mockUserRole,
      );

      expect(result).toEqual(mockPaginatedResponse);
      expect(service.getFacilityTypes).toHaveBeenCalledWith(
        1,
        12,
        mockUserRole,
        undefined,
      );
    });

    it('should return paginated facility types with category filter', async () => {
      service.getFacilityTypes.mockResolvedValue(mockPaginatedResponse);

      const result = await controller.getFacilityTypes(1, 12, 3, mockUserRole);

      expect(result).toEqual(mockPaginatedResponse);
      expect(service.getFacilityTypes).toHaveBeenCalledWith(
        1,
        12,
        mockUserRole,
        3,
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
        3,
      );
    });

    it('should handle invalid page and limit values', async () => {
      service.getFacilityTypes.mockResolvedValue(mockPaginatedResponse);

      const result = await controller.getFacilityTypes(
        0,
        0,
        undefined,
        mockUserRole,
      );

      expect(result).toEqual(mockPaginatedResponse);
      expect(service.getFacilityTypes).toHaveBeenCalledWith(
        0,
        0,
        mockUserRole,
        undefined,
      );
    });
  });

  describe('GET /facility-types/all', () => {
    it('should return all facility types', async () => {
      const mockTypes = [mockFacilityType];
      service.getAllFacilityTypes.mockResolvedValue(mockTypes);

      const result = await controller.getAllFacilityTypes(mockUserRole);

      expect(result).toEqual(mockTypes);
      expect(service.getAllFacilityTypes).toHaveBeenCalledWith(mockUserRole);
    });
  });

  describe('GET /facility-types/:id', () => {
    it('should return facility type by ID successfully', async () => {
      service.getFacilityTypeById.mockResolvedValue(mockFacilityType);

      const result = await controller.getFacilityTypeById(
        mockFacilityTypeId,
        mockUserRole,
      );

      expect(result).toEqual(mockFacilityType);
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
      const mockTypes = [mockFacilityType];
      service.getFacilityTypesByCoworkingId.mockResolvedValue(mockTypes);

      const result = await controller.getFacilityTypesByCoworkingId(
        1,
        mockUserRole,
      );

      expect(result).toEqual(mockTypes);
      expect(service.getFacilityTypesByCoworkingId).toHaveBeenCalledWith(
        1,
        mockUserRole,
      );
    });
  });

  describe('POST /facility-types/coworking', () => {
    const addDto: AddFacilityToCoworkingDto = {
      coworkingId: 1,
      facilityTypeId: 2,
      quantity: 5,
    };

    it('should add facility to coworking successfully', async () => {
      const result = { id: 1, ...addDto };
      service.addFacilityToCoworking.mockResolvedValue(result);

      const response = await controller.addFacilityToCoworking(
        addDto,
        mockUserRole,
      );

      expect(response).toEqual(result);
      expect(service.addFacilityToCoworking).toHaveBeenCalledWith(
        addDto,
        mockUserRole,
      );
    });
  });

  describe('PUT /facility-types/coworking/quantity', () => {
    const updateQuantityDto: UpdateFacilityQuantityDto = {
      coworkingId: 1,
      facilityTypeId: 2,
      newQuantity: 10,
    };

    it('should update facility quantity successfully', async () => {
      const result = { id: 1, ...updateQuantityDto };
      service.updateFacilityQuantity.mockResolvedValue(result);

      const response = await controller.updateFacilityQuantity(
        updateQuantityDto,
        mockUserRole,
      );

      expect(response).toEqual(result);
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
        1,
        2,
        mockUserRole,
      );

      expect(result).toEqual(successResponse);
      expect(service.deleteFacilityFromCoworking).toHaveBeenCalledWith(
        1,
        2,
        mockUserRole,
      );
    });

    it('should handle NotFoundException when facility not found in coworking', async () => {
      service.deleteFacilityFromCoworking.mockRejectedValue(
        new NotFoundException(),
      );

      await expect(
        controller.deleteFacilityFromCoworking(1, 2, mockUserRole),
      ).rejects.toThrow(NotFoundException);
    });
  });
});
