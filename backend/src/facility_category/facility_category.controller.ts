import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseIntPipe,
  Post,
  Put,
  UseGuards,
  UsePipes,
  ValidationPipe
} from '@nestjs/common';
import { FacilityCategoryService } from './facility_category.service';
import { IsAdminGuard } from '../admin/is-admin.guard';
import { CreateFacilityCategoryDto, UpdateFacilityCategoryDto } from './facility_category.dto';
import {ApiOperation} from "@nestjs/swagger";

@Controller('facility-categories')
export class FacilityCategoryController {
  constructor(private readonly facilityCategoryService: FacilityCategoryService) {}

  @Get('/')
  @ApiOperation({summary:"Get all facility categories"})
  async getAllFacilityCategories() {
    return this.facilityCategoryService.getAllFacilityCategories();
  }

  @Get('/:id')
  @ApiOperation({summary:"Get all facility categories"})
  async getFacilityCategoryById(@Param('id', new ParseIntPipe()) id: number) {
    return this.facilityCategoryService.getFacilityCategoryById(id);
  }

  @Post('/')
  @UseGuards(IsAdminGuard)
  @UsePipes(new ValidationPipe())
  @ApiOperation({summary:"Add facility category"})
  async addFacilityCategory(@Body() dto: CreateFacilityCategoryDto) {
    return this.facilityCategoryService.addFacilityCategory(dto);
  }

  @Put('/:id')
  @UseGuards(IsAdminGuard)
  @UsePipes(new ValidationPipe())
  @ApiOperation({summary:"Update facility category"})
  async updateFacilityCategory(@Param('id', new ParseIntPipe()) id: number, @Body() dto: UpdateFacilityCategoryDto) {
    return this.facilityCategoryService.updateFacilityCategory(id, dto);
  }

  @Delete('/:id')
  @UseGuards(IsAdminGuard)
  @ApiOperation({summary:"Delete facility category"})
  async deleteFacilityCategory(@Param('id', new ParseIntPipe()) id: number) {
    return this.facilityCategoryService.deleteFacilityCategory(id);
  }
}
