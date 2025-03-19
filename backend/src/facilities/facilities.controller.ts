import { Body, Controller, Delete, Get, Param, ParseIntPipe, Post, Put, UseGuards } from '@nestjs/common';
import { FacilitiesService } from './facilities.service';
import { IsAdminGuard } from '../admin/is-admin.guard';
import { CreateFacilitiesDto, UpdateFacilitiesDto } from './facilities.dto';

@Controller('facilities')
export class FacilitiesController {
  constructor(private readonly facilitiesService: FacilitiesService) {}

  @Get('/:id')
  async getFacilitiesByCoworkingId(@Param('id', new ParseIntPipe()) coworkingId: number) {
    return this.facilitiesService.getFacilitiesByCoworkingId(coworkingId);
  }

  @Post('/')
  @UseGuards(IsAdminGuard)
  async addFacility(@Body() dto: CreateFacilitiesDto) {
    return this.facilitiesService.addFacility(dto);
  }

  @Put('/:id')
  @UseGuards(IsAdminGuard)
  async updateFacility(@Param('id', new ParseIntPipe()) id: number, @Body() dto: UpdateFacilitiesDto) {
    return this.facilitiesService.updateFacility(id, dto);
  }

  @Delete('/:id')
  @UseGuards(IsAdminGuard)
  async deleteFacility(@Param('id', new ParseIntPipe()) id: number) {
    return this.facilitiesService.deleteFacility(id);
  }
}
