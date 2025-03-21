import {Body, Controller, Patch, Post, Req, UseGuards} from '@nestjs/common';
import { ClientsService } from './clients.service';
import {ClientInfoDto} from "./clients.dto";
import {IsClientGuard} from "./is-client.guard";

@Controller('profiles')
export class ClientsController {
  constructor(private readonly clientsService: ClientsService) {}

  @Patch('/edit')
  @UseGuards(IsClientGuard)
  async editProfile(@Body() dto: ClientInfoDto, @Req() req: any) {
    const userId = req.userId;
    return this.clientsService.editProfile(userId, dto);
  }

}
