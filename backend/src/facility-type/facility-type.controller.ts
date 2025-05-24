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
import { FacilityTypeService } from './facility-type.service';
import { IsAdminGuard } from '../admin/is-admin.guard';
import {
  AddCoworkingFacilityTypesDto, AddFacilityToCoworkingDto,
  CreateFacilityTypeDto,
  UpdateCoworkingFacilityTypesDto, UpdateFacilityQuantityDto,
  UpdateFacilityTypeDto
} from './facility-type.dto';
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
  @UsePipes(new ValidationPipe())
  @ApiOperation({summary:"Add facility type"})
  async addFacilityType(@Body() dto: CreateFacilityTypeDto) {
    return this.facilityTypeService.addFacilityType(dto);
  }

  @Put('/:id')
  @UseGuards(IsAdminGuard)
  @UsePipes(new ValidationPipe())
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

  @Get('/coworking/:id')
  getByCoworkingId(@Param('id', ParseIntPipe) id: number) {
    return this.facilityTypeService.getFacilityTypesByCoworkingId(id);
  }

  @Post('/coworking')
  @UseGuards(IsAdminGuard)
  @UsePipes(new ValidationPipe())
  addToCoworking(@Body() dto: AddFacilityToCoworkingDto) {
    return this.facilityTypeService.addFacilityToCoworking(dto);
  }

  @Put('/coworking/quantity')
  @UseGuards(IsAdminGuard)
  @UsePipes(new ValidationPipe())
  updateQuantity(@Body() dto: UpdateFacilityQuantityDto) {
    return this.facilityTypeService.updateFacilityQuantity(dto);
  }

  @Delete('/coworking/:coworkingId/:facilityTypeId')
  @UseGuards(IsAdminGuard)
  @UsePipes(new ValidationPipe())
  @ApiOperation({ summary: "Remove facility type from coworking" })
  async deleteFacilityFromCoworking(
      @Param('coworkingId', ParseIntPipe) coworkingId: number,
      @Param('facilityTypeId', ParseIntPipe) facilityTypeId: number
  ) {
    return this.facilityTypeService.deleteFacilityFromCoworking(coworkingId, facilityTypeId);
  }
}
