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
import { PropertyService } from './property.service';
import { IsAdminGuard } from '../admin/is-admin.guard';
import {CreatePropertyDto, UpdatePropertyDto} from "./property.dto";
import {ApiOperation} from "@nestjs/swagger";

@Controller('properties')
export class PropertyController {
  constructor(private readonly propertyService: PropertyService) {}

  @Get('/:id')
  @ApiOperation({summary:'Get properties by facility type'})
  async getPropertiesByFacilityType(@Param('id', new ParseIntPipe()) facilityTypeId: number) {
    return this.propertyService.getPropertiesByFacilityType(facilityTypeId);
  }

  @Get('/item/:id')
  @ApiOperation({ summary: 'Get property by ID' })
  async getPropertyById(@Param('id', new ParseIntPipe()) id: number) {
    return this.propertyService.getPropertyById(id);
  }

  @Post('/')
  @UseGuards(IsAdminGuard)
  @UsePipes(new ValidationPipe())
  @ApiOperation({summary:'Add property for facility type'})
  async addProperty(@Body() dto: CreatePropertyDto) {
    return this.propertyService.addProperty(dto);
  }

  @Put('/:id')
  @UseGuards(IsAdminGuard)
  @UsePipes(new ValidationPipe())
  @ApiOperation({summary:'Update property for facility type'})
  async updateProperty(@Param('id', new ParseIntPipe()) id: number, @Body() dto: UpdatePropertyDto) {
    return this.propertyService.updateProperty(id, dto);
  }

  @Delete('/:id')
  @UseGuards(IsAdminGuard)
  @UsePipes(new ValidationPipe())
  @ApiOperation({summary:'Delete property from facility type'})
  async deleteProperty(@Param('id', new ParseIntPipe()) id: number) {
    return this.propertyService.deleteProperty(id);
  }
}
