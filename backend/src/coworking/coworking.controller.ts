import {Body, Controller, Get, Post, Put, UseGuards, Param, ParseIntPipe, Delete, Req} from '@nestjs/common';
import { CoworkingService } from './coworking.service';
import {IsAdminGuard} from "../admin/is-admin.guard";
import {CreateCoworkingDto, UpdateCoworkingDto} from "./coworking.dto";
import {ApiOperation} from "@nestjs/swagger";

@Controller('coworkings')
export class CoworkingController {
  constructor(private readonly coworkingService: CoworkingService) {}

  @Get('/')
  @ApiOperation({summary:"Get all coworkings"})
  async getAllCoworking(){
    return this.coworkingService.getAllCoworking()
  }

  @Get('/:id')
  @ApiOperation({summary:"Get coworking by id"})
  async getCoworkingById(@Param('id', new ParseIntPipe()) id: number){
    return this.coworkingService.getCoworkingById(id)
  }

  @Post('/')
  @UseGuards(IsAdminGuard)
  @ApiOperation({summary:"Add coworking"})
  async addCoworking(@Req() req: any,@Body() dto: CreateCoworkingDto){
    const roleId = req.user.roleId;
    return this.coworkingService.addCoworking(roleId, dto)
  }

  @Put('/:id')
  @UseGuards(IsAdminGuard)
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
