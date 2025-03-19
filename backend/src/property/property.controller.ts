import { Body, Controller, Delete, Get, Param, ParseIntPipe, Post, Put, UseGuards } from '@nestjs/common';
import { PropertyService } from './property.service';
import { IsAdminGuard } from '../admin/is-admin.guard';
import {CreatePropertyDto, UpdatePropertyDto} from "./property.dto";

@Controller('properties')
export class PropertyController {
  constructor(private readonly propertyService: PropertyService) {}

  @Get('/:id')
  async getPropertiesByFacilityType(@Param('id', new ParseIntPipe()) facilityTypeId: number) {
    return this.propertyService.getPropertiesByFacilityType(facilityTypeId);
  }

  @Post('/')
  @UseGuards(IsAdminGuard)
  async addProperty(@Body() dto: CreatePropertyDto) {
    return this.propertyService.addProperty(dto);
  }

  @Put('/:id')
  @UseGuards(IsAdminGuard)
  async updateProperty(@Param('id', new ParseIntPipe()) id: number, @Body() dto: UpdatePropertyDto) {
    return this.propertyService.updateProperty(id, dto);
  }

  @Delete('/:id')
  @UseGuards(IsAdminGuard)
  async deleteProperty(@Param('id', new ParseIntPipe()) id: number) {
    return this.propertyService.deleteProperty(id);
  }
}
