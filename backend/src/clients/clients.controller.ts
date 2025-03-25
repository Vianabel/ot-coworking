import {Body, Controller, ForbiddenException, Patch, Post, Req, UseGuards} from '@nestjs/common';
import { ClientsService } from './clients.service';
import {ClientInfoDto} from "./clients.dto";
import {IsClientGuard} from "./is-client.guard";

@Controller('profiles')
export class ClientsController {
  constructor(private readonly clientsService: ClientsService) {}

  @Patch('/edit')
  @UseGuards(IsClientGuard)
  async editProfile(@Body() dto: ClientInfoDto, @Req() req: any) {
    const { roleId, role } = req.user;

    if (role !== 'client') {//TODO: по идее это надо убрать
      throw new ForbiddenException('Only clients can edit their profile');
    }

    return this.clientsService.editProfile(roleId, dto);
  }
}
