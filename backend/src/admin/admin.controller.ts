import {Body, Controller, Delete, Post, Req, Param} from '@nestjs/common';
import { AdminService } from './admin.service';
import {CreateAdminDto} from "./admin.dto";

@Controller('admin')
export class AdminController {
  constructor(private readonly adminService: AdminService) {}

  @Post('/create')
  async createAdmin(@Req() req: any, @Body() dto: CreateAdminDto){
    const userId = req.userId;
    return this.adminService.createAdmin(userId, dto);
  }

  @Delete('/delete/:targetAdminId')
  async deleteAdmin(@Req() req: any, @Param('targetAdminId') targetAdminId: string) {
    const currentAdminId = req.userId;
    return this.adminService.deleteAdmin(currentAdminId, targetAdminId);
  }

}
