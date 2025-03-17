import {Body, Controller, Patch, Post, Req} from '@nestjs/common';
import { ClientsService } from './clients.service';
import {ClientInfoDto} from "./clients.dto";

@Controller('profile')
export class ClientsController {
  constructor(private readonly clientsService: ClientsService) {}

  @Patch('/edit')
  async editProfile(@Body() dto: ClientInfoDto, @Req() req: any) {
    const userId = req.userId;
    return this.clientsService.editProfile(userId, dto);
  }

}
