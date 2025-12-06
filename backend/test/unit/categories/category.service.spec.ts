import { Test, TestingModule } from '@nestjs/testing';
import { CategoryService } from '../../../src/categories/category.service';
import { CategoryRepository } from '../../../src/categories/category.repository';
import { ConflictException, NotFoundException } from '@nestjs/common';
import {
  CreateCategoryDto,
  UpdateCategoryDto,
} from '../../../src/dto/category.dto';
import { PinoLogger } from 'nestjs-pino';
import { MetricsService } from '../../../src/metrics/metrics.service';

const mockCategoryRepository = {
  getCategories: jest.fn(),
  getCategoryById: jest.fn(),
  getCategoryByName: jest.fn(),
  createCategory: jest.fn(),
  updateCategory: jest.fn(),
  deleteCategory: jest.fn(),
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

describe('CategoryService', () => {
  let service: CategoryService;
  let repository: jest.Mocked<typeof mockCategoryRepository>;
  let metricsService: jest.Mocked<typeof mockMetricsService>;
  let logger: jest.Mocked<typeof mockPinoLogger>;

  const mockCategory = { id: 1, name: 'Electronics' };
  const mockCategories = [
    { id: 1, name: 'Electronics' },
    { id: 2, name: 'Books' },
  ];

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        CategoryService,
        {
          provide: CategoryRepository,
          useValue: mockCategoryRepository,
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

    service = module.get<CategoryService>(CategoryService);
    repository = module.get(CategoryRepository);
    metricsService = module.get(MetricsService);
    logger = module.get(PinoLogger);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('getCategories', () => {
    it('should return array of categories successfully', async () => {
      repository.getCategories.mockResolvedValue(mockCategories);

      const result = await service.getCategories('administrator');

      expect(result).toEqual(mockCategories);
      expect(repository.getCategories).toHaveBeenCalled();
    });

    it('should handle empty categories array', async () => {
      repository.getCategories.mockResolvedValue([]);

      const result = await service.getCategories('user');

      expect(result).toEqual([]);
      expect(result).toHaveLength(0);
    });
  });

  describe('getCategoryById', () => {
    it('should return category when found', async () => {
      repository.getCategoryById.mockResolvedValue(mockCategory);

      const result = await service.getCategoryById(1, 'administrator');

      expect(result).toEqual(mockCategory);
      expect(repository.getCategoryById).toHaveBeenCalledWith(1);
    });

    it('should throw NotFoundException when category not found', async () => {
      repository.getCategoryById.mockResolvedValue(null);

      await expect(service.getCategoryById(999, 'user')).rejects.toThrow(
        NotFoundException,
      );
    });
  });

  describe('createCategory', () => {
    const createDto: CreateCategoryDto = { name: 'New Category' };

    it('should create category successfully when name is unique', async () => {
      repository.getCategoryByName.mockResolvedValue(null);
      const createdCategory = { id: 1, ...createDto };
      repository.createCategory.mockResolvedValue(createdCategory);

      const result = await service.createCategory(createDto, 'administrator');

      expect(result).toEqual(createdCategory);
      expect(repository.getCategoryByName).toHaveBeenCalledWith(createDto.name);
      expect(repository.createCategory).toHaveBeenCalledWith(createDto.name);
    });

    it('should throw ConflictException when category name already exists', async () => {
      repository.getCategoryByName.mockResolvedValue({ id: 1, ...createDto });

      await expect(
        service.createCategory(createDto, 'administrator'),
      ).rejects.toThrow(ConflictException);
    });

    it('should handle empty category name', async () => {
      const emptyDto: CreateCategoryDto = { name: '' };
      repository.getCategoryByName.mockResolvedValue(null);
      const createdCategory = { id: 1, name: '' };
      repository.createCategory.mockResolvedValue(createdCategory);

      const result = await service.createCategory(emptyDto, 'administrator');

      expect(result.name).toBe('');
    });
  });

  describe('updateCategory', () => {
    const updateDto: UpdateCategoryDto = { name: 'Updated Category' };

    it('should update category successfully', async () => {
      const existingCategory = { id: 1, name: 'Old Category' };
      const updatedCategory = { id: 1, name: 'Updated Category' };

      repository.getCategoryById.mockResolvedValue(existingCategory);
      repository.getCategoryByName.mockResolvedValue(null);
      repository.updateCategory.mockResolvedValue(updatedCategory);

      const result = await service.updateCategory(
        1,
        updateDto,
        'administrator',
      );

      expect(result).toEqual(updatedCategory);
      expect(repository.getCategoryById).toHaveBeenCalledWith(1);
      expect(repository.updateCategory).toHaveBeenCalledWith(1, updateDto.name);
    });

    it('should throw NotFoundException when category to update not found', async () => {
      repository.getCategoryById.mockResolvedValue(null);

      await expect(
        service.updateCategory(999, updateDto, 'user'),
      ).rejects.toThrow(NotFoundException);
    });

    it('should throw ConflictException when new name already exists', async () => {
      const existingCategory = { id: 1, name: 'Old Category' };
      const duplicateCategory = { id: 2, name: 'Updated Category' };

      repository.getCategoryById.mockResolvedValue(existingCategory);
      repository.getCategoryByName.mockResolvedValue(duplicateCategory);

      await expect(
        service.updateCategory(1, updateDto, 'administrator'),
      ).rejects.toThrow(ConflictException);
    });

    it('should allow update to same name (self-update)', async () => {
      const existingCategory = { id: 1, name: 'Existing Category' };
      const selfUpdateDto: UpdateCategoryDto = { name: 'Existing Category' };

      repository.getCategoryById.mockResolvedValue(existingCategory);
      repository.getCategoryByName.mockResolvedValue(null);

      const result = await service.updateCategory(
        1,
        selfUpdateDto,
        'administrator',
      );

      expect(result).toEqual(existingCategory);
      expect(repository.updateCategory).not.toHaveBeenCalled();
    });
  });

  describe('deleteCategory', () => {
    it('should delete category successfully', async () => {
      const existingCategory = { id: 1, name: 'To Delete' };
      repository.getCategoryById.mockResolvedValue(existingCategory);
      repository.deleteCategory.mockResolvedValue(existingCategory);

      const result = await service.deleteCategory(1, 'administrator');

      expect(result).toEqual({ message: 'Category successfully deleted' });
      expect(repository.deleteCategory).toHaveBeenCalledWith(1);
    });

    it('should throw NotFoundException when category to delete not found', async () => {
      repository.getCategoryById.mockResolvedValue(null);

      await expect(service.deleteCategory(999, 'user')).rejects.toThrow(
        NotFoundException,
      );
    });

    it('should not call delete when category does not exist', async () => {
      repository.getCategoryById.mockResolvedValue(null);

      await expect(
        service.deleteCategory(999, 'administrator'),
      ).rejects.toThrow(NotFoundException);

      expect(repository.deleteCategory).not.toHaveBeenCalled();
    });
  });

  describe('Edge cases', () => {
    it('should handle service errors gracefully', async () => {
      repository.getCategories.mockRejectedValue(new Error('Database error'));

      await expect(service.getCategories('administrator')).rejects.toThrow(
        'Database error',
      );
    });

    it('should handle null DTO values', async () => {
      const nullDto: CreateCategoryDto = { name: null } as any;
      repository.getCategoryByName.mockResolvedValue(null);
      repository.createCategory.mockResolvedValue({ id: 1, name: null } as any);

      const result = await service.createCategory(nullDto, 'administrator');

      expect(result.name).toBeNull();
    });
  });
});
