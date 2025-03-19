import {Controller, Delete, Get, Param, ParseIntPipe, Post, Put, UseGuards} from '@nestjs/common';
import { PricingService } from './pricing.service';
import {IsAdminGuard} from "../admin/is-admin.guard";
import {CreatePricingDto, UpdatePricingDto} from "./pricing.dto";

@Controller('pricings')
export class PricingController {
  constructor(private readonly pricingService: PricingService) {}

  @Get('/:id')
  async getPricingsForCoworking(@Param('id', new ParseIntPipe()) id: number){
    return this.pricingService.getPricingsForCoworking(id)
  }

  @Post('/')
  @UseGuards(IsAdminGuard)
  async addPriceForCoworking(dto:CreatePricingDto){
    return this.pricingService.addPriceForCoworking(dto)
  }

  @Put('/:id')
  @UseGuards(IsAdminGuard)
  async updatePriceForCoworking(@Param('id', new ParseIntPipe()) id: number, dto:UpdatePricingDto){
    return this.pricingService.updatePriceForCoworking(id, dto)
  }

  @Delete('/:id')
  @UseGuards(IsAdminGuard)
  async deletePriceForCoworking(@Param('id', new ParseIntPipe()) id:number){
    return this.pricingService.deletePriceForCoworking(id)
  }
}
