import { Test, TestingModule } from '@nestjs/testing';
import { FacilityTypeController } from './facility-type.controller';
import { FacilityTypeService } from './facility-type.service';

describe('FacilityTypeController', () => {
  let controller: FacilityTypeController;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [FacilityTypeController],
      providers: [FacilityTypeService],
    }).compile();

    controller = module.get<FacilityTypeController>(FacilityTypeController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });
});
