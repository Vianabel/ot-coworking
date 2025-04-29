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
  FileTypeValidator, BadRequestException
} from '@nestjs/common';
import { PictureService } from './picture.service';
import { IsAdminGuard } from "../admin/is-admin.guard";
import {DeletePictureDto, PictureDto, UpdatePictureDto, UploadPictureDto} from "./picture.dto";
import { ApiOperation, ApiConsumes } from "@nestjs/swagger";
import { FileInterceptor } from '@nestjs/platform-express';
import { diskStorage } from 'multer';
import { extname } from 'path';

@Controller('pictures')
export class PictureController {
  constructor(private readonly pictureService: PictureService) {}

  @Post()
  @UseGuards(IsAdminGuard)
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
      @UploadedFile(
          new ParseFilePipe({
            validators: [
              new MaxFileSizeValidator({ maxSize: 5 * 1024 * 1024 }), // 5MB
              new FileTypeValidator({ fileType: 'image/*' }),
            ],
          })
      ) file: Express.Multer.File,
      @Body() dto: UploadPictureDto
  ) {
    // Преобразуем coworkingId из строки в число
    const coworkingIdNum = dto.coworkingId;
    if (isNaN(coworkingIdNum)) {
      throw new BadRequestException('Invalid coworkingId');
    }
    console.log('File received:', file);
    console.log('DTO received:', dto);
    console.log('Converted coworkingIdNum:', coworkingIdNum);

    return this.pictureService.addPicture({
      coworkingId: coworkingIdNum,
      linkToPicture: `/uploads/${file.filename}`
    });
  }

  @Get('/:id')
  @ApiOperation({summary:'Get pictures by coworkingId'})
  async getPictures(@Param('id', ParseIntPipe) coworkingId: number) {
    return this.pictureService.getPictures(coworkingId);
  }

  @Put('/:id')
  @UseGuards(IsAdminGuard)
  @ApiOperation({summary:'Update picture for coworking'})
  async updatePicture(
      @Param('id', ParseIntPipe) id: number,
      @Body() dto: UpdatePictureDto
  ) {
    return this.pictureService.updatePicture(id, dto);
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