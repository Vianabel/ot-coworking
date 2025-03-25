import {Body, Controller, Delete, Post, Req, Param, UseGuards} from '@nestjs/common';
import { AdminService } from './admin.service';
import {CreateAdminDto} from "./admin.dto";
import {IsAdminGuard} from "./is-admin.guard";

@Controller('admins')
export class AdminController {
  constructor(private readonly adminService: AdminService) {}

  @Post('/')
  @UseGuards(IsAdminGuard)
  async createAdmin(@Body() dto: CreateAdminDto){
    return this.adminService.createAdmin(dto);
  }

  @Delete('/:id')
  @UseGuards(IsAdminGuard)
  async deleteAdmin(@Param('id') id: string) {
    return this.adminService.deleteAdmin(id);
  }

}
