import { Body, Controller, Delete, Get, Param, ParseIntPipe, Post, Put, UseGuards } from '@nestjs/common';
import { FacilityTypeService } from './facility-type.service';
import { IsAdminGuard } from '../admin/is-admin.guard';
import { CreateFacilityTypeDto, UpdateFacilityTypeDto } from './facility-type.dto';
import {ApiOperation} from "@nestjs/swagger";

@Controller('facility-types')
export class FacilityTypeController {
  constructor(private readonly facilityTypeService: FacilityTypeService) {}

  @Get('/')
  @ApiOperation({summary:"Get all facilities types"})
  async getAllFacilityTypes() {
    return this.facilityTypeService.getAllFacilityTypes();
  }

  @Get('/:id')
  @ApiOperation({summary:"Get all facilities types"})
  async getFacilityTypeById(@Param('id', new ParseIntPipe()) id: number) {
    return this.facilityTypeService.getFacilityTypeById(id);
  }

  @Post('/')
  @UseGuards(IsAdminGuard)
  @ApiOperation({summary:"Add facility type"})
  async addFacilityType(@Body() dto: CreateFacilityTypeDto) {
    return this.facilityTypeService.addFacilityType(dto);
  }

  @Put('/:id')
  @UseGuards(IsAdminGuard)
  @ApiOperation({summary:"Update facility type by id"})
  async updateFacilityType(@Param('id', new ParseIntPipe()) id: number, @Body() dto: UpdateFacilityTypeDto) {
    return this.facilityTypeService.updateFacilityType(id, dto);
  }

  @Delete('/:id')
  @UseGuards(IsAdminGuard)
  @ApiOperation({summary:"Delete facility type by id"})
  async deleteFacilityType(@Param('id', new ParseIntPipe()) id: number) {
    return this.facilityTypeService.deleteFacilityType(id);
  }
}
