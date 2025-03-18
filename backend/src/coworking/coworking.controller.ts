import {Body, Controller, Get, Post, Put, UseGuards, Param, ParseIntPipe, Delete} from '@nestjs/common';
import { CoworkingService } from './coworking.service';
import {IsAdminGuard} from "../admin/is-admin.guard";
import {CreateCoworkingDto, UpdateCoworkingDto} from "./coworking.dto";

@Controller('coworking')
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

  @Post('/add')
  @UseGuards(IsAdminGuard)
  async addCoworking(@Body() dto: CreateCoworkingDto){
    return this.coworkingService.addCoworking(dto)
  }

  @Put('/edit/:id')
  @UseGuards(IsAdminGuard)
  async updateCoworking(@Param('id', new ParseIntPipe()) id: number, @Body() dto: UpdateCoworkingDto){
    return this.coworkingService.updateCoworking(id, dto);
  }

  @Delete('/delete/:id')
  @UseGuards(IsAdminGuard)
  async deleteCoworking(@Param('id', new ParseIntPipe()) id: number){
    return this.coworkingService.deleteCoworking(id)
  }


}
