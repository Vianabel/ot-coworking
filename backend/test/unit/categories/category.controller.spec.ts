import { Test, TestingModule } from '@nestjs/testing';
import { CategoryController } from '../../../src/categories/category.controller';
import { CategoryService } from '../../../src/categories/category.service';
import {
  CreateCategoryDto,
  UpdateCategoryDto,
} from '../../../src/dto/category.dto';
import { ConflictException, NotFoundException } from '@nestjs/common';
import { PinoLogger } from 'nestjs-pino';

const mockCategoryService = {
  getCategories: jest.fn(),
  getCategoryById: jest.fn(),
  createCategory: jest.fn(),
  updateCategory: jest.fn(),
  deleteCategory: jest.fn(),
};

const mockPinoLogger: Partial<PinoLogger> = {
  info: jest.fn(),
  error: jest.fn(),
  debug: jest.fn(),
  warn: jest.fn(),
  setContext: jest.fn(),
};

describe('CategoryController', () => {
  let controller: CategoryController;
  let service: typeof mockCategoryService;
  let logger: typeof mockPinoLogger;

  const mockCategory = { id: 1, name: 'Electronics' };
  const mockCategories = [
    { id: 1, name: 'Electronics' },
    { id: 2, name: 'Books' },
  ];

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [CategoryController],
      providers: [
        {
          provide: CategoryService,
          useValue: mockCategoryService,
        },
        {
          provide: PinoLogger,
          useValue: mockPinoLogger,
        },
      ],
    }).compile();

    controller = module.get<CategoryController>(CategoryController);
    service = module.get(CategoryService);
    logger = module.get(PinoLogger);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('GET /categories', () => {
    it('should return all categories successfully', async () => {
      service.getCategories.mockResolvedValue(mockCategories);

      const result = await controller.getCategories('administrator');

      expect(result).toEqual(mockCategories);
      expect(service.getCategories).toHaveBeenCalledWith('administrator');
    });

    it('should handle empty categories list', async () => {
      service.getCategories.mockResolvedValue([]);

      const result = await controller.getCategories('user');

      expect(result).toEqual([]);
      expect(service.getCategories).toHaveBeenCalledWith('user');
    });
  });

  describe('GET /categories/:id', () => {
    it('should return category by ID successfully', async () => {
      service.getCategoryById.mockResolvedValue(mockCategory);

      const result = await controller.getCategoryById(1, 'administrator');

      expect(result).toEqual(mockCategory);
      expect(service.getCategoryById).toHaveBeenCalledWith(1, 'administrator');
    });

    it('should propagate NotFoundException from service', async () => {
      service.getCategoryById.mockRejectedValue(new NotFoundException());

      await expect(controller.getCategoryById(999, 'user')).rejects.toThrow(
        NotFoundException,
      );
    });
  });

  describe('POST /categories', () => {
    const createDto: CreateCategoryDto = { name: 'New Category' };

    it('should create category successfully', async () => {
      service.createCategory.mockResolvedValue({ id: 1, ...createDto });

      const result = await controller.createCategory(
        createDto,
        'administrator',
      );

      expect(result).toEqual({ id: 1, ...createDto });
      expect(service.createCategory).toHaveBeenCalledWith(
        createDto,
        'administrator',
      );
    });

    it('should handle ConflictException when category exists', async () => {
      service.createCategory.mockRejectedValue(new ConflictException());

      await expect(
        controller.createCategory(createDto, 'administrator'),
      ).rejects.toThrow(ConflictException);
    });
  });

  describe('PUT /categories/:id', () => {
    const updateDto: UpdateCategoryDto = { name: 'Updated Category' };

    it('should update category successfully', async () => {
      const updatedCategory = { id: 1, name: 'Updated Category' };
      service.updateCategory.mockResolvedValue(updatedCategory);

      const result = await controller.updateCategory(
        1,
        updateDto,
        'administrator',
      );

      expect(result).toEqual(updatedCategory);
      expect(service.updateCategory).toHaveBeenCalledWith(
        1,
        updateDto,
        'administrator',
      );
    });

    it('should handle NotFoundException when category not found', async () => {
      service.updateCategory.mockRejectedValue(new NotFoundException());

      await expect(
        controller.updateCategory(999, updateDto, 'user'),
      ).rejects.toThrow(NotFoundException);
    });
  });

  describe('DELETE /categories/:id', () => {
    it('should delete category successfully', async () => {
      const successResponse = { message: 'Category successfully deleted' };
      service.deleteCategory.mockResolvedValue(successResponse);

      const result = await controller.deleteCategory(1, 'administrator');

      expect(result).toEqual(successResponse);
      expect(service.deleteCategory).toHaveBeenCalledWith(1, 'administrator');
    });

    it('should handle NotFoundException when category not found', async () => {
      service.deleteCategory.mockRejectedValue(new NotFoundException());

      await expect(controller.deleteCategory(999, 'user')).rejects.toThrow(
        NotFoundException,
      );
    });
  });
});
