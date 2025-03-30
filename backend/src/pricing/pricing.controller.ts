import {Controller, Delete, Get, Param, ParseIntPipe, Post, Put, UseGuards} from '@nestjs/common';
import { PricingService } from './pricing.service';
import {IsAdminGuard} from "../admin/is-admin.guard";
import {CreatePricingDto, UpdatePricingDto} from "./pricing.dto";
import {ApiOperation} from "@nestjs/swagger";

@Controller('pricings')
export class PricingController {
  constructor(private readonly pricingService: PricingService) {}

  @Get('/:id')
  @ApiOperation({summary:'Get pricings by coworkingId'})
  async getPricingsForCoworking(@Param('id', new ParseIntPipe()) id: number){
    return this.pricingService.getPricingsForCoworking(id)
  }

  @Post('/')
  @UseGuards(IsAdminGuard)
  @ApiOperation({summary:'Add pricing for coworking'})
  async addPriceForCoworking(dto:CreatePricingDto){
    return this.pricingService.addPriceForCoworking(dto)
  }

  @Put('/:id')
  @UseGuards(IsAdminGuard)
  @ApiOperation({summary:'Update pricing for coworking'})
  async updatePriceForCoworking(@Param('id', new ParseIntPipe()) id: number, dto:UpdatePricingDto){
    return this.pricingService.updatePriceForCoworking(id, dto)
  }

  @Delete('/:id')
  @UseGuards(IsAdminGuard)
  @ApiOperation({summary:'Delete pricing from coworking'})
  async deletePriceForCoworking(@Param('id', new ParseIntPipe()) id:number){
    return this.pricingService.deletePriceForCoworking(id)
  }
}
