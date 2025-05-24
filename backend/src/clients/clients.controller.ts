import {
  Body,
  Controller,
  ForbiddenException,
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

  @Patch('/edit')
  @UseGuards(IsClientGuard)
  @UsePipes(new ValidationPipe())
  @ApiOperation({summary:"Edit Profile"})
  async editProfile(@Body() dto: ClientInfoDto, @Req() req: any) {
    const roleId= req.user;
    return this.clientsService.editProfile(roleId, dto);
  }
}
