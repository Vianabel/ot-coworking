import {Body, Controller, Delete, Post, Req, Param, UseGuards, UsePipes, ValidationPipe} from '@nestjs/common';
import { AdminService } from './admin.service';
import {CreateAdminDto} from "./admin.dto";
import {IsAdminGuard} from "./is-admin.guard";
import {ApiOperation, ApiTags} from "@nestjs/swagger";

@Controller('admins')
export class AdminController {
  constructor(private readonly adminService: AdminService) {}

  @Post('/')//TODO:возможно в последствии полностью убрать
  @UseGuards(IsAdminGuard)
  @UsePipes(new ValidationPipe())
  @ApiOperation({summary:'Add admin'})
  async createAdmin(@Body() dto: CreateAdminDto){
    return this.adminService.createAdmin(dto);
  }

  @Delete('/:id')
  @UseGuards(IsAdminGuard)
  @UsePipes(new ValidationPipe())
  @ApiOperation({summary:'Delete admin'})
  async deleteAdmin(@Param('id') id: string) {
    return this.adminService.deleteAdmin(id);
  }

}
