import { Test, TestingModule } from '@nestjs/testing';
import { FacilityTypeService } from './facility-type.service';

describe('FacilityTypeService', () => {
  let service: FacilityTypeService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [FacilityTypeService],
    }).compile();

    service = module.get<FacilityTypeService>(FacilityTypeService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});
