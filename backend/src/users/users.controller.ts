import {Body, Controller, Post, Req, UseGuards} from '@nestjs/common';
import { UsersService } from './users.service';
import { CreateUserDto, LoginUserDto } from './users.dto';
import {IsClientGuard} from "../clients/is-client.guard";

@Controller('users')
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @Post('/register')
  async register(@Body() dto: CreateUserDto) {
    return this.usersService.register(dto);
  }

  @Post('/login')
  async login(@Body() dto: LoginUserDto) {
    return this.usersService.login(dto);
  }

  @Post('/logout')
  @UseGuards(IsClientGuard)
  async logout(@Req() req: any) {
    const { roleId, role } = req.user;
    return this.usersService.logout(roleId, role);
  }

  @Post('/refresh-token')
  @UseGuards(IsClientGuard)
  async refreshToken(@Body('refreshToken') refreshToken: string) {
    return this.usersService.refreshToken(refreshToken);
  }
}
