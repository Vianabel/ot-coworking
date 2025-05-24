import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseIntPipe,
  Post,
  Put,
  Query,
  UseGuards, UsePipes,
  ValidationPipe
} from '@nestjs/common';
import { LocationService } from './location.service';
import { IsAdminGuard } from '../admin/is-admin.guard';
import { CreateLocationDto, UpdateLocationDto } from './location.dto';
import {ApiOperation} from "@nestjs/swagger";

@Controller('locations')
export class LocationController {
  constructor(private readonly locationService: LocationService) {}

  @Get('/')
  @ApiOperation({summary:"Get locations with pagination"})
  async getAllLocations(
      @Query('page') page: number = 1,
      @Query('limit') limit: number = 8
  ) {
    return this.locationService.getAllLocations(page, limit);
  }

  @Get('/all')
  @ApiOperation({summary:"Get all locations (for search)"})
  async getAllLocationsWithoutPagination() {
    return this.locationService.getAllLocationsWithoutPagination();
  }

  @Get('/free/:coworkingId')
  @ApiOperation({ summary: 'Get free locations + current coworking location' })
  async getFreeLocations(@Param('coworkingId', new ParseIntPipe()) coworkingId: number) {
    return this.locationService.getFreeLocations(coworkingId);
  }

  @Get('/free-new')
  @ApiOperation({ summary: 'Get free locations' })
  async getFreeLocationsForNew() {
    return this.locationService.getFreeLocationsForNew();
  }

  @Get('/:id')
  @ApiOperation({summary:"Get location by id"})
  async getLocationById(@Param('id', new ParseIntPipe()) id: number) {
    return this.locationService.getLocationById(id);
  }

  @Post('/')
  @UseGuards(IsAdminGuard)
  @UsePipes(new ValidationPipe())
  @ApiOperation({summary:"Add location"})
  async addLocation(@Body() dto: CreateLocationDto) {
    return this.locationService.addLocation(dto);
  }

  @Put('/:id')
  @UseGuards(IsAdminGuard)
  @UsePipes(new ValidationPipe())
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
