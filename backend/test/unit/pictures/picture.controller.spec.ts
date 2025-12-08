import { Test, TestingModule } from '@nestjs/testing';
import { PictureController } from '../../../src/pictures/picture.controller';
import { PictureService } from '../../../src/pictures/picture.service';
import {
  BadRequestException,
  NotFoundException,
  ConflictException,
} from '@nestjs/common';
import { PinoLogger } from 'nestjs-pino';

const mockPictureService = {
  getPictureById: jest.fn(),
  addPicture: jest.fn(),
  updatePicture: jest.fn(),
  deletePicture: jest.fn(),
};

const mockPinoLogger: Partial<PinoLogger> = {
  info: jest.fn(),
  error: jest.fn(),
  debug: jest.fn(),
  warn: jest.fn(),
  setContext: jest.fn(),
};

describe('PictureController', () => {
  let controller: PictureController;
  let service: typeof mockPictureService;
  let logger: typeof mockPinoLogger;

  const mockPicture = {
    id: 1,
    coworkingId: 1,
    linkToPicture: 'https://s3.amazonaws.com/bucket/images/test.jpg',
  };

  const mockFile = {
    originalname: 'test.jpg',
    mimetype: 'image/jpeg',
    size: 1024 * 1024,
    buffer: Buffer.from('test'),
  } as Express.Multer.File;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [PictureController],
      providers: [
        {
          provide: PictureService,
          useValue: mockPictureService,
        },
        {
          provide: PinoLogger,
          useValue: mockPinoLogger,
        },
      ],
    }).compile();

    controller = module.get<PictureController>(PictureController);
    service = module.get(PictureService);
    logger = module.get(PinoLogger);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('GET /pictures/:id', () => {
    it('should return picture by ID successfully', async () => {
      service.getPictureById.mockResolvedValue(mockPicture);

      const result = await controller.getPictureByPictureId(1, 'user');

      expect(result).toEqual(mockPicture);
      expect(service.getPictureById).toHaveBeenCalledWith(1, 'user');
    });

    it('should propagate NotFoundException from service', async () => {
      service.getPictureById.mockRejectedValue(new NotFoundException());

      await expect(
        controller.getPictureByPictureId(999, 'user'),
      ).rejects.toThrow(NotFoundException);
    });
  });

  describe('POST /pictures', () => {
    const uploadDto = { coworkingId: 1 };

    it('should add picture successfully', async () => {
      const createdPicture = { ...mockPicture };
      service.addPicture.mockResolvedValue(createdPicture);

      const result = await controller.addPicture(mockFile, uploadDto, 'user');

      expect(result).toEqual(createdPicture);
      expect(service.addPicture).toHaveBeenCalledWith(mockFile, 1, 'user');
    });

    it('should propagate NotFoundException from service', async () => {
      service.addPicture.mockRejectedValue(new NotFoundException());

      await expect(
        controller.addPicture(mockFile, uploadDto, 'user'),
      ).rejects.toThrow(NotFoundException);
    });

    it('should propagate ConflictException from service', async () => {
      service.addPicture.mockRejectedValue(new ConflictException());

      await expect(
        controller.addPicture(mockFile, uploadDto, 'user'),
      ).rejects.toThrow(ConflictException);
    });

    it('should propagate BadRequestException from service', async () => {
      service.addPicture.mockRejectedValue(new BadRequestException());

      await expect(
        controller.addPicture(mockFile, uploadDto, 'user'),
      ).rejects.toThrow(BadRequestException);
    });
  });

  describe('PUT /pictures/:id', () => {
    const updateDto = { coworkingId: 2 };

    it('should update picture successfully', async () => {
      const updatedPicture = { ...mockPicture, coworkingId: 2 };
      service.updatePicture.mockResolvedValue(updatedPicture);

      const result = await controller.updatePicture(
        1,
        mockFile,
        updateDto,
        'user',
      );

      expect(result).toEqual(updatedPicture);
      expect(service.updatePicture).toHaveBeenCalledWith(
        1,
        mockFile,
        2,
        'user',
      );
    });

    it('should update picture without coworkingId', async () => {
      const updatedPicture = { ...mockPicture };
      service.updatePicture.mockResolvedValue(updatedPicture);

      const result = await controller.updatePicture(1, mockFile, {}, 'user');

      expect(result).toEqual(updatedPicture);
      expect(service.updatePicture).toHaveBeenCalledWith(
        1,
        mockFile,
        undefined,
        'user',
      );
    });

    it('should propagate NotFoundException from service', async () => {
      service.updatePicture.mockRejectedValue(new NotFoundException());

      await expect(
        controller.updatePicture(1, mockFile, updateDto, 'user'),
      ).rejects.toThrow(NotFoundException);
    });

    it('should propagate BadRequestException from service', async () => {
      service.updatePicture.mockRejectedValue(new BadRequestException());

      await expect(
        controller.updatePicture(1, mockFile, updateDto, 'user'),
      ).rejects.toThrow(BadRequestException);
    });
  });

  describe('DELETE /pictures/:id', () => {
    it('should delete picture successfully', async () => {
      const successResponse = { message: 'Изображение удалено' };
      service.deletePicture.mockResolvedValue(successResponse);

      const result = await controller.deletePicture(1, 'user');

      expect(result).toEqual(successResponse);
      expect(service.deletePicture).toHaveBeenCalledWith(1, 'user');
    });

    it('should propagate NotFoundException from service', async () => {
      service.deletePicture.mockRejectedValue(new NotFoundException());

      await expect(controller.deletePicture(999, 'user')).rejects.toThrow(
        NotFoundException,
      );
    });
  });

  describe('Edge cases', () => {
    it('should handle large file in POST request', async () => {
      const largeFile = {
        ...mockFile,
        size: 3 * 1024 * 1024, // 3MB
      } as Express.Multer.File;
      service.addPicture.mockRejectedValue(new BadRequestException());

      await expect(
        controller.addPicture(largeFile, { coworkingId: 1 }, 'user'),
      ).rejects.toThrow(BadRequestException);
    });

    it('should handle non-image file in PUT request', async () => {
      const nonImageFile = {
        ...mockFile,
        mimetype: 'application/pdf',
      } as Express.Multer.File;
      service.updatePicture.mockRejectedValue(new BadRequestException());

      await expect(
        controller.updatePicture(1, nonImageFile, {}, 'user'),
      ).rejects.toThrow(BadRequestException);
    });
  });
});
