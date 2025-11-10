import {
  Body,
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Param,
  ParseIntPipe,
  UseInterceptors,
  UploadedFile,
  BadRequestException,
  ValidationPipe,
  UsePipes,
} from '@nestjs/common';
import { PictureService } from './picture.service';
import {
  DeletePictureDto,
  UpdatePictureDto,
  UploadPictureDto,
} from '../dto/picture.dto';
import {
  ApiOperation,
  ApiConsumes,
  ApiTags,
  ApiResponse,
  ApiBody,
} from '@nestjs/swagger';
import { FileInterceptor } from '@nestjs/platform-express';
import { diskStorage } from 'multer';
import { extname } from 'path';
import fs from 'fs'; //TODO беда беда

@ApiTags('pictures')
@Controller('pictures')
export class PictureController {
  constructor(private readonly pictureService: PictureService) {}

  @Get('/:id')
  @ApiOperation({ summary: 'Получить список картинок по ID коворкинга' })
  @ApiResponse({ status: 200, description: 'Картинки успешно получены' })
  @ApiResponse({ status: 404, description: 'Коворкинг с таким ID не найден' })
  async getPictures(@Param('id', ParseIntPipe) coworkingId: number) {
    return this.pictureService.getPictures(coworkingId);
  }

  @Get('/by-id/:id')
  @ApiOperation({ summary: 'Получить картинку по её ID' })
  @ApiResponse({ status: 200, description: 'Картинка успешно найдена' })
  @ApiResponse({ status: 404, description: 'Картинка с таким ID не найдена' })
  async getPictureByPictureId(@Param('id', ParseIntPipe) coworkingId: number) {
    return this.pictureService.getPictures(coworkingId);
  }

  @Post()
  @UsePipes(new ValidationPipe())
  @ApiOperation({ summary: 'Добавить картинку для коворкинга' })
  @ApiConsumes('multipart/form-data')
  @ApiBody({ type: UploadPictureDto })
  @ApiResponse({ status: 201, description: 'Картинка успешно добавлена' })
  @ApiResponse({
    status: 400,
    description: 'Ошибка валидации данных или файла',
  })
  @UseInterceptors(
    FileInterceptor('image', {
      storage: diskStorage({
        destination: './uploads',
        filename: (req, file, cb) => {
          const randomName = Array(32)
            .fill(null)
            .map(() => Math.round(Math.random() * 16).toString(16))
            .join('');
          return cb(null, `${randomName}${extname(file.originalname)}`);
        },
      }),
    }),
  )
  async addPicture(
    @UploadedFile() file: Express.Multer.File,
    @Body() dto: UploadPictureDto,
  ) {
    const coworkingIdNum = Number(dto.coworkingId);
    if (isNaN(coworkingIdNum)) {
      throw new BadRequestException('Invalid coworkingId');
    }

    return this.pictureService.addPicture({
      coworkingId: coworkingIdNum,
      linkToPicture: `/uploads/${file.filename}`,
    });
  }

  @Put('/:id')
  @UsePipes(new ValidationPipe())
  @ApiOperation({ summary: 'Обновить картинку для коворкинга по ID' })
  @ApiConsumes('multipart/form-data')
  @ApiBody({ type: UpdatePictureDto })
  @ApiResponse({ status: 200, description: 'Картинка успешно обновлена' })
  @ApiResponse({
    status: 400,
    description: 'Ошибка валидации данных или файла',
  })
  @ApiResponse({ status: 404, description: 'Картинка с таким ID не найдена' })
  @UseInterceptors(
    FileInterceptor('image', {
      storage: diskStorage({
        destination: './uploads',
        filename: (req, file, cb) => {
          const randomName = Array(32)
            .fill(null)
            .map(() => Math.round(Math.random() * 16).toString(16))
            .join('');
          return cb(null, `${randomName}${extname(file.originalname)}`);
        },
      }),
    }),
  )
  async updatePicture(
    @Param('id', ParseIntPipe) id: number,
    @UploadedFile() file: Express.Multer.File,
    @Body() dto: UpdatePictureDto,
  ) {
    const existingPicture = await this.pictureService.getPictureById(id);

    if (existingPicture !== null) {
      if (existingPicture.linkToPicture) {
        const fs = require('fs');
        const path = require('path');
        const oldFilePath = path.join(
          process.cwd(),
          existingPicture.linkToPicture,
        );
        if (fs.existsSync(oldFilePath)) {
          fs.unlinkSync(oldFilePath);
        }
      }
    }

    return this.pictureService.updatePicture(id, {
      ...dto,
      linkToPicture: `/uploads/${file.filename}`,
    });
  }

  @Delete('/:id')
  @ApiOperation({ summary: 'Удалить картинку из коворкинга по ID' })
  @ApiBody({ type: DeletePictureDto })
  @ApiResponse({ status: 200, description: 'Картинка успешно удалена' })
  @ApiResponse({ status: 404, description: 'Картинка с таким ID не найдена' })
  async deletePicture(@Param('id', ParseIntPipe) id: number) {
    return this.pictureService.deletePicture(id);
  }
}
