import { Body, Controller, Delete, Get, Param, ParseIntPipe, Post, Put, UseGuards } from '@nestjs/common';
import { FacilityTypeService } from './facility-type.service';
import { IsAdminGuard } from '../admin/is-admin.guard';
import { CreateFacilityTypeDto, UpdateFacilityTypeDto } from './facility-type.dto';

@Controller('facility-types')
export class FacilityTypeController {
  constructor(private readonly facilityTypeService: FacilityTypeService) {}

  @Get('/')
  async getAllFacilityTypes() {
    return this.facilityTypeService.getAllFacilityTypes();
  }

  @Post('/')
  @UseGuards(IsAdminGuard)
  async addFacilityType(@Body() dto: CreateFacilityTypeDto) {
    return this.facilityTypeService.addFacilityType(dto);
  }

  @Put('/:id')
  @UseGuards(IsAdminGuard)
  async updateFacilityType(@Param('id', new ParseIntPipe()) id: number, @Body() dto: UpdateFacilityTypeDto) {
    return this.facilityTypeService.updateFacilityType(id, dto);
  }

  @Delete('/:id')
  @UseGuards(IsAdminGuard)
  async deleteFacilityType(@Param('id', new ParseIntPipe()) id: number) {
    return this.facilityTypeService.deleteFacilityType(id);
  }
}
