import { Body, Controller, Delete, Get, Param, ParseIntPipe, Post, Put, UseGuards } from '@nestjs/common';
import { LocationService } from './location.service';
import { IsAdminGuard } from '../admin/is-admin.guard';
import { CreateLocationDto, UpdateLocationDto } from './location.dto';

@Controller('locations')
export class LocationController {
  constructor(private readonly locationService: LocationService) {}

  @Get('/:id')
  async getLocationById(@Param('id', new ParseIntPipe()) id: number) {
    return this.locationService.getLocationById(id);
  }

  @Post('/')
  @UseGuards(IsAdminGuard)
  async addLocation(@Body() dto: CreateLocationDto) {
    return this.locationService.addLocation(dto);
  }

  @Put('/:id')
  @UseGuards(IsAdminGuard)
  async updateLocation(@Param('id', new ParseIntPipe()) id: number, @Body() dto: UpdateLocationDto) {
    return this.locationService.updateLocation(id, dto);
  }

  @Delete('/:id')
  @UseGuards(IsAdminGuard)
  async deleteLocation(@Param('id', new ParseIntPipe()) id: number) {
    return this.locationService.deleteLocation(id);
  }
}
