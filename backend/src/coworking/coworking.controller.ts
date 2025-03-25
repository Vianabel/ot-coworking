import {Body, Controller, Get, Post, Put, UseGuards, Param, ParseIntPipe, Delete, Req} from '@nestjs/common';
import { CoworkingService } from './coworking.service';
import {IsAdminGuard} from "../admin/is-admin.guard";
import {CreateCoworkingDto, UpdateCoworkingDto} from "./coworking.dto";

@Controller('coworkings')
export class CoworkingController {
  constructor(private readonly coworkingService: CoworkingService) {}

  @Get('/')
  async getAllCoworking(){
    return this.coworkingService.getAllCoworking()
  }

  @Get('/:id')
  async getCoworkingById(@Param('id', new ParseIntPipe()) id: number){
    return this.coworkingService.getCoworkingById(id)
  }

  @Post('/')
  @UseGuards(IsAdminGuard)
  async addCoworking(@Req() req: any,@Body() dto: CreateCoworkingDto){
    const roleId = req.user;
    return this.coworkingService.addCoworking(roleId, dto)
  }

  @Put('/:id')
  @UseGuards(IsAdminGuard)
  async updateCoworking(@Param('id', new ParseIntPipe()) id: number, @Body() dto: UpdateCoworkingDto){
    return this.coworkingService.updateCoworking(id, dto);
  }

  @Delete('/:id')
  @UseGuards(IsAdminGuard)
  async deleteCoworking(@Param('id', new ParseIntPipe()) id: number){
    return this.coworkingService.deleteCoworking(id)
  }
}
