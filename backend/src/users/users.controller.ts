import {Body, Controller, Post, Req, UseGuards} from '@nestjs/common';
import { UsersService } from './users.service';
import { CreateUserDto, LoginUserDto } from './users.dto';
import {IsClientGuard} from "../clients/is-client.guard";
import {ApiOperation} from "@nestjs/swagger";
import {IsAdminGuard} from "../admin/is-admin.guard";
import {IsUserGuard} from "./is-user.guard";

@Controller('users')
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @Post('/register')
  @ApiOperation({summary:'Registration new user'})
  async register(@Body() dto: CreateUserDto) {
    return this.usersService.register(dto);
  }

  @Post('/login')
  @ApiOperation({summary:'Login'})
  async login(@Body() dto: LoginUserDto) {
    return this.usersService.login(dto);
  }

  @Post('/logout')
  @UseGuards(IsUserGuard)
  @ApiOperation({summary:'Logout'})
  async logout(@Req() req: any) {
    const { roleId, role } = req.user;
    return this.usersService.logout(roleId, role);
  }

  @Post('/refresh-token')
  @UseGuards(IsUserGuard)
  @ApiOperation({summary:'Get new token'})
  async refreshToken(@Body('refreshToken') refreshToken: string) {
    return this.usersService.refreshToken(refreshToken);
  }
}
