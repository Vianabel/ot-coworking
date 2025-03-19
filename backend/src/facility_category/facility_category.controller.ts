import { Body, Controller, Delete, Get, Param, ParseIntPipe, Post, Put, UseGuards } from '@nestjs/common';
import { FacilityCategoryService } from './facility_category.service';
import { IsAdminGuard } from '../admin/is-admin.guard';
import { CreateFacilityCategoryDto, UpdateFacilityCategoryDto } from './facility_category.dto';

@Controller('facility-categories')
export class FacilityCategoryController {
  constructor(private readonly facilityCategoryService: FacilityCategoryService) {}

  @Get('/')
  async getAllFacilityCategories() {
    return this.facilityCategoryService.getAllFacilityCategories();
  }

  @Post('/')
  @UseGuards(IsAdminGuard)
  async addFacilityCategory(@Body() dto: CreateFacilityCategoryDto) {
    return this.facilityCategoryService.addFacilityCategory(dto);
  }

  @Put('/:id')
  @UseGuards(IsAdminGuard)
  async updateFacilityCategory(@Param('id', new ParseIntPipe()) id: number, @Body() dto: UpdateFacilityCategoryDto) {
    return this.facilityCategoryService.updateFacilityCategory(id, dto);
  }

  @Delete('/:id')
  @UseGuards(IsAdminGuard)
  async deleteFacilityCategory(@Param('id', new ParseIntPipe()) id: number) {
    return this.facilityCategoryService.deleteFacilityCategory(id);
  }
}
