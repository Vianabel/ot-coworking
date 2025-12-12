import { Test, TestingModule } from '@nestjs/testing';
import { S3Service } from '../../../src/pictures/s3.service';
import { PinoLogger } from 'nestjs-pino';
import { MetricsService } from '../../../src/metrics/metrics.service';
import {
  S3Client,
  PutObjectCommand,
  DeleteObjectCommand,
} from '@aws-sdk/client-s3';

jest.mock('@aws-sdk/client-s3', () => {
  return {
    S3Client: jest.fn().mockImplementation(() => ({
      send: jest.fn(),
    })),
    PutObjectCommand: jest.fn(),
    DeleteObjectCommand: jest.fn(),
  };
});

jest.mock('dotenv', () => ({
  config: jest.fn(),
}));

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

describe('S3Service', () => {
  let service: S3Service;
  let metricsService: jest.Mocked<typeof mockMetricsService>;
  let logger: jest.Mocked<typeof mockPinoLogger>;
  let mockS3Client: { send: jest.Mock };

  const mockFileBuffer = Buffer.from('test file content');
  const mockKey = 'images/test-file.jpg';
  const mockContentType = 'image/jpeg';

  beforeEach(async () => {
    jest.clearAllMocks();

    process.env.S3_ACCESS_KEY = 'test-access-key';
    process.env.S3_SECRET_ACCESS_KEY = 'test-secret-key';
    process.env.S3_URL = 'http://s3.example.com';
    process.env.S3_BACKET_NAME = 'test-bucket';

    mockS3Client = {
      send: jest.fn(),
    };

    (S3Client as jest.Mock).mockImplementation(() => mockS3Client);

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        S3Service,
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

    service = module.get<S3Service>(S3Service);
    metricsService = module.get(MetricsService);
    logger = module.get(PinoLogger);
  });

  afterEach(() => {
    delete process.env.S3_ACCESS_KEY;
    delete process.env.S3_SECRET_ACCESS_KEY;
    delete process.env.S3_URL;
    delete process.env.S3_BACKET_NAME;
  });

  describe('initialization', () => {
    it('should initialize successfully with correct environment variables', () => {
      expect(service).toBeDefined();
      expect(S3Client).toHaveBeenCalledWith({
        region: 'auto',
        endpoint: 'http://s3.example.com',
        credentials: {
          accessKeyId: 'test-access-key',
          secretAccessKey: 'test-secret-key',
        },
        forcePathStyle: true,
      });
    });

    it('should throw error when S3_ACCESS_KEY is missing', () => {
      delete process.env.S3_ACCESS_KEY;

      expect(() => {
        new S3Service(logger, metricsService);
      }).toThrow('Missing required S3 configuration in environment variables');
    });

    it('should throw error when S3_SECRET_ACCESS_KEY is missing', () => {
      delete process.env.S3_SECRET_ACCESS_KEY;

      expect(() => {
        new S3Service(logger, metricsService);
      }).toThrow('Missing required S3 configuration in environment variables');
    });

    it('should throw error when S3_URL is missing', () => {
      delete process.env.S3_URL;

      expect(() => {
        new S3Service(logger, metricsService);
      }).toThrow('Missing required S3 configuration in environment variables');
    });

    it('should throw error when S3_BACKET_NAME is missing', () => {
      delete process.env.S3_BACKET_NAME;

      expect(() => {
        new S3Service(logger, metricsService);
      }).toThrow('Missing required S3 configuration in environment variables');
    });
  });

  describe('uploadFile', () => {
    it('should upload file successfully', async () => {
      const mockPutObjectCommandInstance = {};

      mockS3Client.send.mockResolvedValue({});

      const result = await service.uploadFile(
        mockFileBuffer,
        mockKey,
        mockContentType,
      );

      expect(result).toBe(
        'http://s3.example.com/test-bucket/images/test-file.jpg',
      );

      expect(PutObjectCommand).toHaveBeenCalledWith({
        Bucket: 'test-bucket',
        Key: mockKey,
        Body: mockFileBuffer,
        ContentType: mockContentType,
      });

      expect(mockS3Client.send).toHaveBeenCalledWith(
        mockPutObjectCommandInstance,
      );
    });

    it('should throw error when upload fails', async () => {
      const uploadError = new Error('Upload failed');
      mockS3Client.send.mockRejectedValue(uploadError);

      await expect(
        service.uploadFile(mockFileBuffer, mockKey, mockContentType),
      ).rejects.toThrow('Upload failed');
    });
  });

  describe('deleteFile', () => {
    it('should delete file successfully', async () => {
      const mockDeleteObjectCommandInstance = {};

      mockS3Client.send.mockResolvedValue({});

      await service.deleteFile(mockKey);

      expect(DeleteObjectCommand).toHaveBeenCalledWith({
        Bucket: 'test-bucket',
        Key: mockKey,
      });

      expect(mockS3Client.send).toHaveBeenCalledWith(
        mockDeleteObjectCommandInstance,
      );
    });

    it('should throw error when delete fails', async () => {
      const deleteError = new Error('Delete failed');
      mockS3Client.send.mockRejectedValue(deleteError);

      await expect(service.deleteFile(mockKey)).rejects.toThrow(
        'Delete failed',
      );
    });
  });

  describe('generateFileName', () => {
    const originalRandom = Math.random;
    const originalRound = Math.round;

    beforeEach(() => {
      Math.random = jest.fn(() => 0.5);
      Math.round = jest.fn((num) => Math.floor(num));
    });

    afterEach(() => {
      Math.random = originalRandom;
      Math.round = originalRound;
    });

    it('should generate random file name with correct extension', () => {
      const originalName = 'photo.jpg';
      const fileName = service.generateFileName(originalName);

      expect(fileName).toBe('images/88888888888888888888888888888888.jpg');
    });

    it('should handle files without extension', () => {
      const originalName = 'file-without-extension';
      const fileName = service.generateFileName(originalName);

      expect(fileName).toBe(
        'images/88888888888888888888888888888888.file-without-extension',
      );
    });

    it('should handle files with multiple dots', () => {
      const originalName = 'my.photo.image.png';
      const fileName = service.generateFileName(originalName);

      expect(fileName).toBe('images/88888888888888888888888888888888.png');
    });
  });

  describe('error handling', () => {
    it('should log and rethrow S3 errors', async () => {
      const s3Error = new Error('S3 Service Unavailable');
      mockS3Client.send.mockRejectedValue(s3Error);

      await expect(
        service.uploadFile(mockFileBuffer, mockKey, mockContentType),
      ).rejects.toThrow(s3Error);
    });
  });
});
