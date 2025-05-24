import {
  Body,
  Controller,
  Get,
  Post,
  Put,
  UseGuards,
  Param,
  ParseIntPipe,
  Delete,
  Req,
  Query,
  BadRequestException, DefaultValuePipe, ValidationPipe, UsePipes
} from '@nestjs/common';
import { CoworkingService } from './coworking.service';
import {IsAdminGuard} from "../admin/is-admin.guard";
import {CreateCoworkingDto, UpdateCoworkingDto} from "./coworking.dto";
import {ApiOperation} from "@nestjs/swagger";

@Controller('coworkings')
export class CoworkingController {
  constructor(private readonly coworkingService: CoworkingService) {}

  @Get('/filter')
  @ApiOperation({ summary: "Get filtered coworkings with pagination" })
  async getFilteredCoworkings(
      @Query('capacity') capacity?: string,
      @Query('minPrice') minPrice?: string,
      @Query('maxPrice') maxPrice?: string,
      @Query('city') city?: string,
      @Query('categoryId') categoryId?: string,
      @Query('facilityTypeIds') facilityTypeIds?: string,
      @Query('status') status?: string,
      @Query('sort') sort?: string,
      @Query('page') page: string = '1',
      @Query('limit') limit: string = '12'
  ) {
    const parsedFilters = {
      capacity: capacity ? parseInt(capacity, 10) : undefined,
      minPrice: minPrice ? parseFloat(minPrice) : undefined,
      maxPrice: maxPrice ? parseFloat(maxPrice) : undefined,
      city,
      categoryId: categoryId ? parseInt(categoryId, 10) : undefined,
      facilityTypeIds: facilityTypeIds ? facilityTypeIds.split(',').map(Number) : [],
      status: status === 'true' ? true : status === 'false' ? false : undefined,
      sort,
      page: parseInt(page, 10) || 1,
      limit: parseInt(limit, 10) || 12
    };

    if (isNaN(parsedFilters.page) || parsedFilters.page < 1) parsedFilters.page = 1;
    if (isNaN(parsedFilters.limit) || parsedFilters.limit < 1) parsedFilters.limit = 12;

    return this.coworkingService.getFilteredCoworkings(parsedFilters, parsedFilters.page, parsedFilters.limit);
  }

  @Get('/')
  @ApiOperation({summary:"Get coworkings with pagination"})
  async getAllCoworkings(
      @Query('page', ParseIntPipe) page: number = 1,
      @Query('limit', ParseIntPipe) limit: number = 12,
  ) {
    return this.coworkingService.getAllCoworkings(page, limit);
  }

  @Get('/all')
  @ApiOperation({summary:"Get all coworkings (for search)"})
  async getAllCoworkingsWithoutPagination() {
    return this.coworkingService.getAllCoworkingsWithoutPagination();
  }

  @Get('/:id')
  @ApiOperation({summary:"Get coworking by id"})
  async getCoworkingById(@Param('id', new ParseIntPipe()) id: number){
    return this.coworkingService.getCoworkingById(id)
  }

  @Post('/')
  @UseGuards(IsAdminGuard)
  @UsePipes(new ValidationPipe({ transform: true }))
  @ApiOperation({summary:"Add coworking"})
  async addCoworking(@Req() req: any,@Body() dto: CreateCoworkingDto){
    const roleId = req.user.roleId;
    return this.coworkingService.addCoworking(roleId, dto)
  }

  @Put('/:id')
  @UseGuards(IsAdminGuard)
  @UsePipes(new ValidationPipe({ transform: true }))
  @ApiOperation({summary:"Update coworking by id"})
  async updateCoworking(@Param('id', new ParseIntPipe()) id: number, @Body() dto: UpdateCoworkingDto){
    return this.coworkingService.updateCoworking(id, dto);
  }

  @Delete('/:id')
  @UseGuards(IsAdminGuard)
  @ApiOperation({summary:"Delete coworking by id"})
  async deleteCoworking(@Param('id', new ParseIntPipe()) id: number){
    return this.coworkingService.deleteCoworking(id)
  }
}
