import { Test, TestingModule } from '@nestjs/testing';
import { PictureService } from '../../../src/pictures/picture.service';
import { PictureRepository } from '../../../src/pictures/picture.repository';
import { CoworkingRepository } from '../../../src/coworkings/coworking.repository';
import { S3Service } from '../../../src/pictures/s3.service';
import {
  BadRequestException,
  ConflictException,
  NotFoundException,
} from '@nestjs/common';
import { PinoLogger } from 'nestjs-pino';
import { MetricsService } from '../../../src/metrics/metrics.service';

const mockPictureRepository = {
  getPictureById: jest.fn(),
  getPictureCountByCoworkingId: jest.fn(),
  createPicture: jest.fn(),
  updatePicture: jest.fn(),
  deletePicture: jest.fn(),
};

const mockCoworkingRepository = {
  coworkingExists: jest.fn(),
};

const mockS3Service = {
  generateFileName: jest.fn(),
  uploadFile: jest.fn(),
  deleteFile: jest.fn(),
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

describe('PictureService', () => {
  let service: PictureService;
  let pictureRepository: jest.Mocked<typeof mockPictureRepository>;
  let coworkingRepository: jest.Mocked<typeof mockCoworkingRepository>;
  let s3Service: jest.Mocked<typeof mockS3Service>;
  let metricsService: jest.Mocked<typeof mockMetricsService>;
  let logger: jest.Mocked<typeof mockPinoLogger>;

  const mockPicture = {
    id: 1,
    coworkingId: 1,
    linkToPicture: 'https://s3.amazonaws.com/bucket/images/test.jpg',
  };

  const mockFile = {
    originalname: 'test.jpg',
    mimetype: 'image/jpeg',
    size: 1024 * 1024, // 1MB
    buffer: Buffer.from('test'),
  } as Express.Multer.File;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        PictureService,
        {
          provide: PictureRepository,
          useValue: mockPictureRepository,
        },
        {
          provide: CoworkingRepository,
          useValue: mockCoworkingRepository,
        },
        {
          provide: S3Service,
          useValue: mockS3Service,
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

    service = module.get<PictureService>(PictureService);
    pictureRepository = module.get(PictureRepository);
    coworkingRepository = module.get(CoworkingRepository);
    s3Service = module.get(S3Service);
    metricsService = module.get(MetricsService);
    logger = module.get(PinoLogger);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('getPictureById', () => {
    it('should return picture when found', async () => {
      pictureRepository.getPictureById.mockResolvedValue(mockPicture);

      const result = await service.getPictureById(1, 'user');

      expect(result).toEqual(mockPicture);
      expect(pictureRepository.getPictureById).toHaveBeenCalledWith(1);
    });

    it('should throw NotFoundException when picture not found', async () => {
      pictureRepository.getPictureById.mockResolvedValue(null);

      await expect(service.getPictureById(999, 'user')).rejects.toThrow(
        NotFoundException,
      );
    });
  });

  describe('addPicture', () => {
    beforeEach(() => {
      s3Service.generateFileName.mockReturnValue('generated-test.jpg');
      s3Service.uploadFile.mockResolvedValue(
        'https://s3.amazonaws.com/bucket/images/generated-test.jpg',
      );
    });

    it('should add picture successfully', async () => {
      const createdPicture = { ...mockPicture };
      coworkingRepository.coworkingExists.mockResolvedValue(true);
      pictureRepository.getPictureCountByCoworkingId.mockResolvedValue(5);
      pictureRepository.createPicture.mockResolvedValue(createdPicture);

      const result = await service.addPicture(mockFile, 1, 'user');

      expect(result).toEqual(createdPicture);
      expect(coworkingRepository.coworkingExists).toHaveBeenCalledWith(1);
      expect(
        pictureRepository.getPictureCountByCoworkingId,
      ).toHaveBeenCalledWith(1);
      expect(s3Service.generateFileName).toHaveBeenCalledWith('test.jpg');
      expect(s3Service.uploadFile).toHaveBeenCalledWith(
        mockFile.buffer,
        'generated-test.jpg',
        'image/jpeg',
      );
      expect(pictureRepository.createPicture).toHaveBeenCalledWith({
        coworkingId: 1,
        linkToPicture:
          'https://s3.amazonaws.com/bucket/images/generated-test.jpg',
      });
    });

    it('should throw BadRequestException when file size exceeds limit', async () => {
      const largeFile = {
        ...mockFile,
        size: 3 * 1024 * 1024, // 3MB
      } as Express.Multer.File;

      await expect(service.addPicture(largeFile, 1, 'user')).rejects.toThrow(
        BadRequestException,
      );
    });

    it('should throw BadRequestException when file is not an image', async () => {
      const nonImageFile = {
        ...mockFile,
        mimetype: 'application/pdf',
      } as Express.Multer.File;

      await expect(service.addPicture(nonImageFile, 1, 'user')).rejects.toThrow(
        BadRequestException,
      );
    });

    it('should throw NotFoundException when coworking not found', async () => {
      coworkingRepository.coworkingExists.mockResolvedValue(false);

      await expect(service.addPicture(mockFile, 999, 'user')).rejects.toThrow(
        NotFoundException,
      );
    });

    it('should throw ConflictException when image limit reached', async () => {
      coworkingRepository.coworkingExists.mockResolvedValue(true);
      pictureRepository.getPictureCountByCoworkingId.mockResolvedValue(10);

      await expect(service.addPicture(mockFile, 1, 'user')).rejects.toThrow(
        ConflictException,
      );
    });

    it('should allow adding picture when limit is 9', async () => {
      const createdPicture = { ...mockPicture };
      coworkingRepository.coworkingExists.mockResolvedValue(true);
      pictureRepository.getPictureCountByCoworkingId.mockResolvedValue(9);
      pictureRepository.createPicture.mockResolvedValue(createdPicture);

      const result = await service.addPicture(mockFile, 1, 'user');

      expect(result).toEqual(createdPicture);
    });
  });

  describe('updatePicture', () => {
    beforeEach(() => {
      s3Service.generateFileName.mockReturnValue('updated-test.jpg');
      s3Service.uploadFile.mockResolvedValue(
        'https://s3.amazonaws.com/bucket/images/updated-test.jpg',
      );
    });

    it('should update picture successfully', async () => {
      const oldPicture = {
        ...mockPicture,
        linkToPicture: 'https://s3.amazonaws.com/bucket/images/old.jpg',
      };
      const updatedPicture = {
        ...oldPicture,
        linkToPicture:
          'https://s3.amazonaws.com/bucket/images/updated-test.jpg',
      };

      pictureRepository.getPictureById.mockResolvedValue(oldPicture);
      s3Service.deleteFile.mockResolvedValue(undefined);
      pictureRepository.updatePicture.mockResolvedValue(updatedPicture);

      const result = await service.updatePicture(1, mockFile, 2, 'user');

      expect(result).toEqual(updatedPicture);
      expect(pictureRepository.getPictureById).toHaveBeenCalledWith(1);
      expect(s3Service.deleteFile).toHaveBeenCalledWith('images/old.jpg');
      expect(s3Service.generateFileName).toHaveBeenCalledWith('test.jpg');
      expect(s3Service.uploadFile).toHaveBeenCalledWith(
        mockFile.buffer,
        'updated-test.jpg',
        'image/jpeg',
      );
      expect(pictureRepository.updatePicture).toHaveBeenCalledWith(1, {
        linkToPicture:
          'https://s3.amazonaws.com/bucket/images/updated-test.jpg',
        coworkingId: 2,
      });
    });

    it('should update picture without changing coworking when coworkingId not provided', async () => {
      const oldPicture = { ...mockPicture };
      const updatedPicture = {
        ...oldPicture,
        linkToPicture:
          'https://s3.amazonaws.com/bucket/images/updated-test.jpg',
      };

      pictureRepository.getPictureById.mockResolvedValue(oldPicture);
      s3Service.deleteFile.mockResolvedValue(undefined);
      pictureRepository.updatePicture.mockResolvedValue(updatedPicture);

      const result = await service.updatePicture(
        1,
        mockFile,
        undefined,
        'user',
      );

      expect(result).toEqual(updatedPicture);
      expect(pictureRepository.updatePicture).toHaveBeenCalledWith(1, {
        linkToPicture:
          'https://s3.amazonaws.com/bucket/images/updated-test.jpg',
      });
    });

    it('should throw BadRequestException when file size exceeds limit', async () => {
      const largeFile = {
        ...mockFile,
        size: 3 * 1024 * 1024, // 3MB
      } as Express.Multer.File;

      await expect(
        service.updatePicture(1, largeFile, undefined, 'user'),
      ).rejects.toThrow(BadRequestException);
    });

    it('should throw BadRequestException when file is not an image', async () => {
      const nonImageFile = {
        ...mockFile,
        mimetype: 'application/pdf',
      } as Express.Multer.File;

      await expect(
        service.updatePicture(1, nonImageFile, undefined, 'user'),
      ).rejects.toThrow(BadRequestException);
    });

    it('should throw NotFoundException when picture not found', async () => {
      pictureRepository.getPictureById.mockResolvedValue(null);

      await expect(
        service.updatePicture(999, mockFile, undefined, 'user'),
      ).rejects.toThrow(NotFoundException);
    });

    it('should not delete old file when linkToPicture is empty', async () => {
      const oldPicture = {
        ...mockPicture,
        linkToPicture: null,
      };
      pictureRepository.getPictureById.mockResolvedValue(oldPicture);
      pictureRepository.updatePicture.mockResolvedValue({ ...oldPicture });

      await service.updatePicture(1, mockFile, undefined, 'user');

      expect(s3Service.deleteFile).not.toHaveBeenCalled();
    });
  });

  describe('deletePicture', () => {
    it('should delete picture successfully', async () => {
      pictureRepository.getPictureById.mockResolvedValue(mockPicture);
      s3Service.deleteFile.mockResolvedValue(undefined);
      pictureRepository.deletePicture.mockResolvedValue(undefined);

      const result = await service.deletePicture(1, 'user');

      expect(result).toEqual({ message: 'Изображение удалено' });
      expect(pictureRepository.getPictureById).toHaveBeenCalledWith(1);
      expect(s3Service.deleteFile).toHaveBeenCalledWith('images/test.jpg');
      expect(pictureRepository.deletePicture).toHaveBeenCalledWith(1);
    });

    it('should throw NotFoundException when picture not found', async () => {
      pictureRepository.getPictureById.mockResolvedValue(null);

      await expect(service.deletePicture(999, 'user')).rejects.toThrow(
        NotFoundException,
      );
    });

    it('should not delete file from S3 when linkToPicture is empty', async () => {
      const pictureWithoutLink = {
        ...mockPicture,
        linkToPicture: null,
      };
      pictureRepository.getPictureById.mockResolvedValue(pictureWithoutLink);
      pictureRepository.deletePicture.mockResolvedValue(undefined);

      await service.deletePicture(1, 'user');

      expect(s3Service.deleteFile).not.toHaveBeenCalled();
    });
  });

  describe('Edge cases', () => {
    it('should handle file with no extension in addPicture', async () => {
      const fileWithoutExtension = {
        ...mockFile,
        originalname: 'test',
      } as Express.Multer.File;

      s3Service.generateFileName.mockReturnValue('generated-test');
      s3Service.uploadFile.mockResolvedValue(
        'https://s3.amazonaws.com/bucket/images/generated-test',
      );
      coworkingRepository.coworkingExists.mockResolvedValue(true);
      pictureRepository.getPictureCountByCoworkingId.mockResolvedValue(5);
      pictureRepository.createPicture.mockResolvedValue(mockPicture);

      await service.addPicture(fileWithoutExtension, 1, 'user');

      expect(s3Service.generateFileName).toHaveBeenCalledWith('test');
    });
  });
});
