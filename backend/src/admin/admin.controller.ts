import {Body, Controller, Delete, Post, Req, Param, UseGuards} from '@nestjs/common';
import { AdminService } from './admin.service';
import {CreateAdminDto} from "./admin.dto";
import {IsAdminGuard} from "./is-admin.guard";

@Controller('admins')
export class AdminController {
  constructor(private readonly adminService: AdminService) {}

  @Post('/')
  @UseGuards(IsAdminGuard)
  async createAdmin(@Req() req: any, @Body() dto: CreateAdminDto){
    const userId = req.userId;
    return this.adminService.createAdmin(userId, dto);
  }

  @Delete('/:id')
  @UseGuards(IsAdminGuard)
  async deleteAdmin(@Req() req: any, @Param('id') id: string) {
    const currentAdminId = req.userId;
    return this.adminService.deleteAdmin(currentAdminId, id);
  }

}
