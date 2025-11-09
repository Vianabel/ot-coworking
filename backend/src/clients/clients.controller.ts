import { Body, Controller, Get, Patch, Req, UsePipes, ValidationPipe } from "@nestjs/common";
import { ClientsService } from "./clients.service";
import { ClientInfoDto } from "../dto/clients.dto";
import { ApiOperation, ApiTags } from "@nestjs/swagger";

@ApiTags("profiles")
@Controller("profiles")
export class ClientsController {
  constructor(private readonly clientsService: ClientsService) {}

  @Get()
  @ApiOperation({ summary: "Получение профиля" })
  async getProfile(@Req() req: any) {
    const clientId = req.user.roleId;
    return await this.clientsService.getProfile(clientId);
  }

  @Patch("/edit")
  @UsePipes(new ValidationPipe())
  @ApiOperation({ summary: "Edit Profile" })
  async editProfile(@Body() dto: ClientInfoDto, @Req() req: any) {
    const roleId = req.user.roleId;
    return this.clientsService.editProfile(roleId, dto);
  }
}
