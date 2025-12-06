import { Test, TestingModule } from '@nestjs/testing';
import { FacilityCategoryService } from '../../../src/facility_category/facility_category.service';
import { FacilityCategoryRepository } from '../../../src/facility_category/facility_category.repository';
import { ConflictException, NotFoundException } from '@nestjs/common';
import {
  CreateFacilityCategoryDto,
  UpdateFacilityCategoryDto,
} from '../../../src/dto/facility_category.dto';
import { PinoLogger } from 'nestjs-pino';
import { MetricsService } from '../../../src/metrics/metrics.service';

const mockFacilityCategoryRepository = {
  getFacilityCategories: jest.fn(),
  getFacilityCategoryById: jest.fn(),
  getFacilityCategoryByName: jest.fn(),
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

const mockMetricsService = {
  trackOperation: jest.fn(),
};

describe('FacilityCategoryService', () => {
  let service: FacilityCategoryService;
  let facilityCategoryRepository: jest.Mocked<
    typeof mockFacilityCategoryRepository
  >;

  const mockUserRole = 'administrator';
  const mockCategoryId = 1;
  const mockCategoryName = 'Технологии';

  const mockCategory = {
    id: mockCategoryId,
    name: mockCategoryName,
  };

  const mockCategories = [
    mockCategory,
    { id: 2, name: 'Мебель' },
    { id: 3, name: 'Кухня' },
  ];

  beforeEach(async () => {
    mockMetricsService.trackOperation.mockImplementation(
      async (entity, operation, userRole, callback) => {
        return callback();
      },
    );

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        FacilityCategoryService,
        {
          provide: FacilityCategoryRepository,
          useValue: mockFacilityCategoryRepository,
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

    service = module.get<FacilityCategoryService>(FacilityCategoryService);
    facilityCategoryRepository = module.get(FacilityCategoryRepository);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('getFacilityCategories', () => {
    it('should return all facility categories', async () => {
      facilityCategoryRepository.getFacilityCategories.mockResolvedValue(
        mockCategories,
      );

      const result = await service.getFacilityCategories(mockUserRole);

      expect(result).toEqual(mockCategories);
      expect(
        facilityCategoryRepository.getFacilityCategories,
      ).toHaveBeenCalled();
      expect(mockMetricsService.trackOperation).toHaveBeenCalled();
    });

    it('should return empty array when no categories exist', async () => {
      facilityCategoryRepository.getFacilityCategories.mockResolvedValue([]);

      const result = await service.getFacilityCategories(mockUserRole);

      expect(result).toEqual([]);
    });
  });

  describe('getFacilityCategoryById', () => {
    it('should return facility category when found', async () => {
      facilityCategoryRepository.getFacilityCategoryById.mockResolvedValue(
        mockCategory,
      );

      const result = await service.getFacilityCategoryById(
        mockCategoryId,
        mockUserRole,
      );

      expect(result).toEqual(mockCategory);
      expect(
        facilityCategoryRepository.getFacilityCategoryById,
      ).toHaveBeenCalledWith(mockCategoryId);
    });

    it('should throw NotFoundException when category not found', async () => {
      facilityCategoryRepository.getFacilityCategoryById.mockResolvedValue(
        null,
      );

      await expect(
        service.getFacilityCategoryById(999, mockUserRole),
      ).rejects.toThrow(NotFoundException);
    });
  });

  describe('createFacilityCategory', () => {
    const createDto: CreateFacilityCategoryDto = {
      name: 'Новая категория',
    };

    it('should create facility category successfully', async () => {
      const createdCategory = { id: 4, ...createDto };
      facilityCategoryRepository.getFacilityCategoryByName.mockResolvedValue(
        null,
      );
      facilityCategoryRepository.createFacilityCategory.mockResolvedValue(
        createdCategory,
      );

      const result = await service.createFacilityCategory(
        createDto,
        mockUserRole,
      );

      expect(result).toEqual(createdCategory);
      expect(
        facilityCategoryRepository.getFacilityCategoryByName,
      ).toHaveBeenCalledWith(createDto.name);
      expect(
        facilityCategoryRepository.createFacilityCategory,
      ).toHaveBeenCalledWith(createDto.name);
    });

    it('should throw ConflictException when category with same name exists', async () => {
      const existingCategory = { id: 1, name: createDto.name };
      facilityCategoryRepository.getFacilityCategoryByName.mockResolvedValue(
        existingCategory,
      );

      await expect(
        service.createFacilityCategory(createDto, mockUserRole),
      ).rejects.toThrow(ConflictException);
    });
  });

  describe('updateFacilityCategory', () => {
    const updateDto: UpdateFacilityCategoryDto = {
      name: 'Обновленная категория',
    };

    it('should update facility category successfully', async () => {
      const updatedCategory = { id: mockCategoryId, ...updateDto };
      facilityCategoryRepository.getFacilityCategoryById.mockResolvedValue(
        mockCategory,
      );
      facilityCategoryRepository.getFacilityCategoryByName.mockResolvedValue(
        null,
      );
      facilityCategoryRepository.updateFacilityCategory.mockResolvedValue(
        updatedCategory,
      );

      const result = await service.updateFacilityCategory(
        mockCategoryId,
        updateDto,
        mockUserRole,
      );

      expect(result).toEqual(updatedCategory);
      expect(
        facilityCategoryRepository.getFacilityCategoryById,
      ).toHaveBeenCalledWith(mockCategoryId);
      expect(
        facilityCategoryRepository.getFacilityCategoryByName,
      ).toHaveBeenCalledWith(updateDto.name);
      expect(
        facilityCategoryRepository.updateFacilityCategory,
      ).toHaveBeenCalledWith(mockCategoryId, updateDto.name);
    });

    it('should throw NotFoundException when category to update not found', async () => {
      facilityCategoryRepository.getFacilityCategoryById.mockResolvedValue(
        null,
      );

      await expect(
        service.updateFacilityCategory(999, updateDto, mockUserRole),
      ).rejects.toThrow(NotFoundException);
    });

    it('should throw ConflictException when new name already exists', async () => {
      const duplicateCategory = { id: 2, name: updateDto.name };
      facilityCategoryRepository.getFacilityCategoryById.mockResolvedValue(
        mockCategory,
      );
      facilityCategoryRepository.getFacilityCategoryByName.mockResolvedValue(
        duplicateCategory,
      );

      await expect(
        service.updateFacilityCategory(mockCategoryId, updateDto, mockUserRole),
      ).rejects.toThrow(ConflictException);
    });
  });

  describe('deleteFacilityCategory', () => {
    it('should delete facility category successfully', async () => {
      facilityCategoryRepository.getFacilityCategoryById.mockResolvedValue(
        mockCategory,
      );
      facilityCategoryRepository.deleteFacilityCategory.mockResolvedValue(
        undefined,
      );

      const result = await service.deleteFacilityCategory(
        mockCategoryId,
        mockUserRole,
      );

      expect(result).toEqual({ message: 'Категория оборудования удалена' });
      expect(
        facilityCategoryRepository.getFacilityCategoryById,
      ).toHaveBeenCalledWith(mockCategoryId);
      expect(
        facilityCategoryRepository.deleteFacilityCategory,
      ).toHaveBeenCalledWith(mockCategoryId);
    });

    it('should throw NotFoundException when category to delete not found', async () => {
      facilityCategoryRepository.getFacilityCategoryById.mockResolvedValue(
        null,
      );

      await expect(
        service.deleteFacilityCategory(999, mockUserRole),
      ).rejects.toThrow(NotFoundException);
    });
  });

  describe('Edge cases', () => {
    it('should handle repository errors gracefully', async () => {
      facilityCategoryRepository.getFacilityCategories.mockRejectedValue(
        new Error('Database error'),
      );

      await expect(service.getFacilityCategories(mockUserRole)).rejects.toThrow(
        'Database error',
      );
    });
  });
});
