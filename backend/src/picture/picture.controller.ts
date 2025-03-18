import {Body, Controller, Get, Post, Put, Delete, UseGuards} from '@nestjs/common';
import { PictureService } from './picture.service';
import {IsAdminGuard} from "../admin/is-admin.guard";
import {DeletePictureDto, PictureDto, UpdatePictureDto} from "./picture.dto";

@Controller('picture')
export class PictureController {
  constructor(private readonly pictureService: PictureService) {}

  @Get('/')
  async getPictures(){
    return this.pictureService.getPictures()
  }

  @Post('/add')
  @UseGuards(IsAdminGuard)
  async addPicture(@Body() dto: PictureDto){
    return this.pictureService.addPicture(dto)
  }

  @Put('/edit')
  @UseGuards(IsAdminGuard)
  async updatePicture(@Body() dto: UpdatePictureDto){
    return this.pictureService.updatePicture(dto)
  }

  @Delete('/delete')
  @UseGuards(IsAdminGuard)
  async  deletePicture(@Body() dto: DeletePictureDto){
    return this.pictureService.deletePicture(dto)
  }


}
