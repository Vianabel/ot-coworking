import {
  Body,
  Controller,
  ForbiddenException, Get,
  Patch,
  Post,
  Req,
  UseGuards,
  UsePipes,
  ValidationPipe
} from '@nestjs/common';
import { ClientsService } from './clients.service';
import {ClientInfoDto} from "./clients.dto";
import {IsClientGuard} from "./is-client.guard";
import {ApiOperation} from "@nestjs/swagger";

@Controller('profiles')
export class ClientsController {
  constructor(private readonly clientsService: ClientsService) {}

  @Get()
  @UseGuards(IsClientGuard)
  @ApiOperation({ summary: 'Получение профиля' })
  async getProfile(@Req() req: any) {
    const clientId = req.user.roleId;
    return await this.clientsService.getProfile(clientId);
  }

  @Patch('/edit')
  @UseGuards(IsClientGuard)
  @UsePipes(new ValidationPipe())
  @ApiOperation({summary:"Edit Profile"})
  async editProfile(@Body() dto: ClientInfoDto, @Req() req: any) {
    const roleId = req.user.roleId;
    return this.clientsService.editProfile(roleId, dto);
  }
}
