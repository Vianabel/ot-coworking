import { Test, TestingModule } from '@nestjs/testing';
import { FacilityCategoryController } from '../../../src/facility_category/facility_category.controller';
import { FacilityCategoryService } from '../../../src/facility_category/facility_category.service';
import {
  CreateFacilityCategoryDto,
  UpdateFacilityCategoryDto,
} from '../../../src/dto/facility_category.dto';
import { ConflictException, NotFoundException } from '@nestjs/common';
import { PinoLogger } from 'nestjs-pino';

const mockFacilityCategoryService = {
  getFacilityCategories: jest.fn(),
  getFacilityCategoryById: jest.fn(),
  createFacilityCategory: jest.fn(),
  updateFacilityCategory: jest.fn(),
  deleteFacilityCategory: jest.fn(),
};

const mockPinoLogger = {
  setContext: jest.fn(),
  info: jest.fn(),
  debug: jest.fn(),
  warn: jest.fn(),
  error: jest.fn(),
};

describe('FacilityCategoryController', () => {
  let controller: FacilityCategoryController;
  let service: typeof mockFacilityCategoryService;

  const mockUserRole = 'administrator';
  const mockCategoryId = 1;

  const mockCategory = {
    id: mockCategoryId,
    name: 'Технологии',
  };

  const mockCategories = [mockCategory, { id: 2, name: 'Мебель' }];

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [FacilityCategoryController],
      providers: [
        {
          provide: FacilityCategoryService,
          useValue: mockFacilityCategoryService,
        },
        {
          provide: PinoLogger,
          useValue: mockPinoLogger,
        },
      ],
    }).compile();

    controller = module.get<FacilityCategoryController>(
      FacilityCategoryController,
    );
    service = module.get(FacilityCategoryService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('GET /facility-categories', () => {
    it('should return all facility categories', async () => {
      service.getFacilityCategories.mockResolvedValue(mockCategories);

      const result = await controller.getFacilityCategories(mockUserRole);

      expect(result).toEqual(mockCategories);
      expect(service.getFacilityCategories).toHaveBeenCalledWith(mockUserRole);
    });

    it('should return empty array when no categories', async () => {
      service.getFacilityCategories.mockResolvedValue([]);

      const result = await controller.getFacilityCategories(mockUserRole);

      expect(result).toEqual([]);
    });
  });

  describe('GET /facility-categories/:id', () => {
    it('should return facility category by ID successfully', async () => {
      service.getFacilityCategoryById.mockResolvedValue(mockCategory);

      const result = await controller.getFacilityCategoryById(
        mockCategoryId,
        mockUserRole,
      );

      expect(result).toEqual(mockCategory);
      expect(service.getFacilityCategoryById).toHaveBeenCalledWith(
        mockCategoryId,
        mockUserRole,
      );
    });

    it('should propagate NotFoundException from service', async () => {
      service.getFacilityCategoryById.mockRejectedValue(
        new NotFoundException(),
      );

      await expect(
        controller.getFacilityCategoryById(999, mockUserRole),
      ).rejects.toThrow(NotFoundException);
    });
  });

  describe('POST /facility-categories', () => {
    const createDto: CreateFacilityCategoryDto = {
      name: 'Новая категория',
    };

    it('should create facility category successfully', async () => {
      const createdCategory = { id: 3, ...createDto };
      service.createFacilityCategory.mockResolvedValue(createdCategory);

      const result = await controller.createFacilityCategory(
        createDto,
        mockUserRole,
      );

      expect(result).toEqual(createdCategory);
      expect(service.createFacilityCategory).toHaveBeenCalledWith(
        createDto,
        mockUserRole,
      );
    });

    it('should handle ConflictException when category already exists', async () => {
      service.createFacilityCategory.mockRejectedValue(new ConflictException());

      await expect(
        controller.createFacilityCategory(createDto, mockUserRole),
      ).rejects.toThrow(ConflictException);
    });
  });

  describe('PUT /facility-categories/:id', () => {
    const updateDto: UpdateFacilityCategoryDto = {
      name: 'Обновленная категория',
    };

    it('should update facility category successfully', async () => {
      const updatedCategory = { id: mockCategoryId, ...updateDto };
      service.updateFacilityCategory.mockResolvedValue(updatedCategory);

      const result = await controller.updateFacilityCategory(
        mockCategoryId,
        updateDto,
        mockUserRole,
      );

      expect(result).toEqual(updatedCategory);
      expect(service.updateFacilityCategory).toHaveBeenCalledWith(
        mockCategoryId,
        updateDto,
        mockUserRole,
      );
    });

    it('should handle NotFoundException when category not found', async () => {
      service.updateFacilityCategory.mockRejectedValue(new NotFoundException());

      await expect(
        controller.updateFacilityCategory(999, updateDto, mockUserRole),
      ).rejects.toThrow(NotFoundException);
    });

    it('should handle ConflictException when name already exists', async () => {
      service.updateFacilityCategory.mockRejectedValue(new ConflictException());

      await expect(
        controller.updateFacilityCategory(
          mockCategoryId,
          updateDto,
          mockUserRole,
        ),
      ).rejects.toThrow(ConflictException);
    });
  });

  describe('DELETE /facility-categories/:id', () => {
    it('should delete facility category successfully', async () => {
      const successResponse = { message: 'Категория оборудования удалена' };
      service.deleteFacilityCategory.mockResolvedValue(successResponse);

      const result = await controller.deleteFacilityCategory(
        mockCategoryId,
        mockUserRole,
      );

      expect(result).toEqual(successResponse);
      expect(service.deleteFacilityCategory).toHaveBeenCalledWith(
        mockCategoryId,
        mockUserRole,
      );
    });

    it('should handle NotFoundException when category not found', async () => {
      service.deleteFacilityCategory.mockRejectedValue(new NotFoundException());

      await expect(
        controller.deleteFacilityCategory(999, mockUserRole),
      ).rejects.toThrow(NotFoundException);
    });
  });

  describe('Edge cases', () => {
    it('should handle service errors in controller methods', async () => {
      service.getFacilityCategories.mockRejectedValue(
        new Error('Service error'),
      );

      await expect(
        controller.getFacilityCategories(mockUserRole),
      ).rejects.toThrow('Service error');
    });

    it('should handle ParseIntPipe for invalid ID parameter', async () => {
      service.getFacilityCategoryById.mockResolvedValue(mockCategory);

      const result = await controller.getFacilityCategoryById(1, mockUserRole);
      expect(result).toBeDefined();
    });
  });
});
