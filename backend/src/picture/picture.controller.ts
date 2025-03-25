import {Body, Controller, Get, Post, Put, Delete, UseGuards, Param, ParseIntPipe} from '@nestjs/common';
import { PictureService } from './picture.service';
import {IsAdminGuard} from "../admin/is-admin.guard";
import {DeletePictureDto, PictureDto, UpdatePictureDto} from "./picture.dto";

@Controller('pictures')
export class PictureController {
  constructor(private readonly pictureService: PictureService) {}

  @Get('/:id')
  async getPictures(@Param('id', new ParseIntPipe()) coworkingId: number){
    return this.pictureService.getPictures(coworkingId)
  }

  @Post('/')
  @UseGuards(IsAdminGuard)
  async addPicture(@Body() dto: PictureDto){
    return this.pictureService.addPicture(dto)
  }

  @Put('/:id')
  @UseGuards(IsAdminGuard)
  async updatePicture(@Param('id', new ParseIntPipe()) id: number, @Body() dto: UpdatePictureDto){
    return this.pictureService.updatePicture(id, dto)
  }

  @Delete('/:id')
  @UseGuards(IsAdminGuard)
  async  deletePicture(@Param('id', new ParseIntPipe()) id: number, @Body() dto: DeletePictureDto){
    return this.pictureService.deletePicture(id, dto)
  }
}
