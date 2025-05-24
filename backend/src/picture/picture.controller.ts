import {
  Body,
  Controller,
  Get,
  Post,
  Put,
  Delete,
  UseGuards,
  Param,
  ParseIntPipe,
  UseInterceptors,
  UploadedFile,
  ParseFilePipe,
  MaxFileSizeValidator,
  FileTypeValidator, BadRequestException, ValidationPipe, UsePipes
} from '@nestjs/common';
import { PictureService } from './picture.service';
import { IsAdminGuard } from "../admin/is-admin.guard";
import {DeletePictureDto, PictureDto, UpdatePictureDto, UploadPictureDto} from "./picture.dto";
import { ApiOperation, ApiConsumes } from "@nestjs/swagger";
import { FileInterceptor } from '@nestjs/platform-express';
import { diskStorage } from 'multer';
import path, { extname } from 'path';
import fs from "fs";

@Controller('pictures')
export class PictureController {
  constructor(private readonly pictureService: PictureService) {}

  @Get('/:id')
  @ApiOperation({summary:'Get pictures by coworkingId'})
  async getPictures(@Param('id', ParseIntPipe) coworkingId: number) {
    return this.pictureService.getPictures(coworkingId);
  }

  @Get('/by-id/:id')
  @ApiOperation({summary:'Get pictures by coworkingId'})
  async getPictureByPictureId(@Param('id', ParseIntPipe) coworkingId: number) {
    return this.pictureService.getPictures(coworkingId);
  }

  @Post()
  @UseGuards(IsAdminGuard)
  @UsePipes(new ValidationPipe())
  @ApiOperation({ summary: 'Add picture for coworking' })
  @ApiConsumes('multipart/form-data')
  @UseInterceptors(FileInterceptor('image', {
    storage: diskStorage({
      destination: './uploads',
      filename: (req, file, cb) => {
        const randomName = Array(32)
            .fill(null)
            .map(() => Math.round(Math.random() * 16).toString(16))
            .join('');
        return cb(null, `${randomName}${extname(file.originalname)}`);
      }
    })
  }))
  async addPicture(
      @UploadedFile() file: Express.Multer.File,
      @Body() dto: UploadPictureDto
  ) {
    console.log("Parsed coworkingId:", dto.coworkingId);
    console.log('File received:', file?.filename);
    console.log('DTO received:', dto?.coworkingId);
    console.log("File received:", file?.filename);
    console.log("DTO received:", dto);

    const coworkingIdNum = Number(dto.coworkingId);
    if (isNaN(coworkingIdNum)) {
      throw new BadRequestException('Invalid coworkingId');
    }

    return this.pictureService.addPicture({
      coworkingId: coworkingIdNum,
      linkToPicture: `/uploads/${file.filename}`
    });
  }

  @Put('/:id')
  @UseGuards(IsAdminGuard)
  @UsePipes(new ValidationPipe())
  @ApiOperation({ summary: 'Update picture for coworking' })
  @ApiConsumes('multipart/form-data')
  @UseInterceptors(FileInterceptor('image', {
    storage: diskStorage({
      destination: './uploads',
      filename: (req, file, cb) => {
        const randomName = Array(32)
            .fill(null)
            .map(() => Math.round(Math.random() * 16).toString(16))
            .join('');
        return cb(null, `${randomName}${extname(file.originalname)}`);
      }
    })
  }))
  async updatePicture(
      @Param('id', ParseIntPipe) id: number,
      @UploadedFile() file: Express.Multer.File,
      @Body() dto: UpdatePictureDto
  ) {
    const existingPicture = await this.pictureService.getPictureById(id);

    if(existingPicture !== null){
      if (existingPicture.linkToPicture) {
        const fs = require('fs');
        const path = require('path');
        const oldFilePath = path.join(process.cwd(), existingPicture.linkToPicture);
        if (fs.existsSync(oldFilePath)) {
          fs.unlinkSync(oldFilePath);
        }
      }
    }

    return this.pictureService.updatePicture(id, {
      ...dto,
      linkToPicture: `/uploads/${file.filename}`
    });
  }

  @Delete('/:id')
  @UseGuards(IsAdminGuard)
  @ApiOperation({summary:'Delete picture from coworking'})
  async deletePicture(
      @Param('id', ParseIntPipe) id: number,
      @Body() dto: DeletePictureDto
  ) {
    return this.pictureService.deletePicture(id, dto);
  }
}