import { Body, Controller, Delete, Get, Param, ParseIntPipe, Post, Put, UseGuards } from '@nestjs/common';
import { LocationService } from './location.service';
import { IsAdminGuard } from '../admin/is-admin.guard';
import { CreateLocationDto, UpdateLocationDto } from './location.dto';
import {ApiOperation} from "@nestjs/swagger";

@Controller('locations')
export class LocationController {
  constructor(private readonly locationService: LocationService) {}

  @Get('/')
  @ApiOperation({summary:"Get location by id"})
  async getAllLocations() {
    return this.locationService.getAllLocations();
  }

  @Get('/free')
  @ApiOperation({ summary: 'Get free locations' })
  async getFreeLocations() {
    return this.locationService.getFreeLocations();
  }

  @Get('/:id')
  @ApiOperation({summary:"Get location by id"})
  async getLocationById(@Param('id', new ParseIntPipe()) id: number) {
    return this.locationService.getLocationById(id);
  }

  @Post('/')
  @UseGuards(IsAdminGuard)
  @ApiOperation({summary:"Add location"})
  async addLocation(@Body() dto: CreateLocationDto) {
    return this.locationService.addLocation(dto);
  }

  @Put('/:id')
  @UseGuards(IsAdminGuard)
  @ApiOperation({summary:"Update location by id"})
  async updateLocation(@Param('id', new ParseIntPipe()) id: number, @Body() dto: UpdateLocationDto) {
    return this.locationService.updateLocation(id, dto);
  }

  @Delete('/:id')
  @UseGuards(IsAdminGuard)
  @ApiOperation({summary:"Delete location by id"})
  async deleteLocation(@Param('id', new ParseIntPipe()) id: number) {
    return this.locationService.deleteLocation(id);
  }
}
