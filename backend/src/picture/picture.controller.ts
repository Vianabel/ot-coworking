import {Body, Controller, Get, Post, Put, Delete, UseGuards, Param, ParseIntPipe} from '@nestjs/common';
import { PictureService } from './picture.service';
import {IsAdminGuard} from "../admin/is-admin.guard";
import {DeletePictureDto, PictureDto, UpdatePictureDto} from "./picture.dto";
import {ApiOperation} from "@nestjs/swagger";

@Controller('pictures')
export class PictureController {
  constructor(private readonly pictureService: PictureService) {}

  @Get('/:id')
  @ApiOperation({summary:'Get pictures by coworkingId'})
  async getPictures(@Param('id', new ParseIntPipe()) coworkingId: number){
    return this.pictureService.getPictures(coworkingId)
  }

  @Post('/')
  @UseGuards(IsAdminGuard)
  @ApiOperation({summary:'Add picture for coworking'})
  async addPicture(@Body() dto: PictureDto){
    return this.pictureService.addPicture(dto)
  }

  @Put('/:id')
  @UseGuards(IsAdminGuard)
  @ApiOperation({summary:'Update picture for coworking'})
  async updatePicture(@Param('id', new ParseIntPipe()) id: number, @Body() dto: UpdatePictureDto){
    return this.pictureService.updatePicture(id, dto)
  }

  @Delete('/:id')
  @UseGuards(IsAdminGuard)
  @ApiOperation({summary:'Update picture from coworking'})
  async  deletePicture(@Param('id', new ParseIntPipe()) id: number, @Body() dto: DeletePictureDto){
    return this.pictureService.deletePicture(id, dto)
  }
}
