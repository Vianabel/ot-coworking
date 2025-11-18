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
  MaxFileSizeValidator,
  ParseFilePipe,
} from '@nestjs/common';
import { PictureService } from './picture.service';
import {
  DeletePictureDto,
  UploadPictureDto,
  UpdatePictureWithFileDto,
} from '../dto/picture.dto';
import {
  ApiOperation,
  ApiConsumes,
  ApiTags,
  ApiResponse,
  ApiBody,
} from '@nestjs/swagger';
import { FileInterceptor } from '@nestjs/platform-express';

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
  async getPictureByPictureId(@Param('id', ParseIntPipe) pictureId: number) {
    return this.pictureService.getPictureById(pictureId);
  }

  @Post()
  @UsePipes(new ValidationPipe())
  @ApiOperation({ summary: 'Добавить картинку для коворкинга' })
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    type: UploadPictureDto,
    required: true,
    description: 'Upload picture for coworking',
  })
  @ApiResponse({ status: 201, description: 'Картинка успешно добавлена' })
  @ApiResponse({
    status: 400,
    description: 'Ошибка валидации данных или файла',
  })
  @UseInterceptors(FileInterceptor('image'))
  async addPicture(
    @UploadedFile(
      new ParseFilePipe({
        validators: [
          new MaxFileSizeValidator({ maxSize: 2 * 1024 * 1024 }), // 2 МБ
        ],
      }),
    )
    file: Express.Multer.File,
    @Body() dto: UploadPictureDto,
  ) {
    const coworkingIdNum = Number(dto.coworkingId);
    if (isNaN(coworkingIdNum)) {
      throw new BadRequestException('Invalid coworkingId');
    }

    return this.pictureService.addPicture(file, coworkingIdNum);
  }

  @Put('/:id')
  @UsePipes(new ValidationPipe())
  @ApiOperation({ summary: 'Обновить картинку для коворкинга по ID' })
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    type: UpdatePictureWithFileDto,
    required: true,
    description: 'Update picture for coworking',
  })
  @ApiResponse({ status: 200, description: 'Картинка успешно обновлена' })
  @ApiResponse({
    status: 400,
    description: 'Ошибка валидации данных или файла',
  })
  @ApiResponse({ status: 404, description: 'Картинка с таким ID не найдена' })
  @UseInterceptors(FileInterceptor('image'))
  async updatePicture(
    @Param('id', ParseIntPipe) id: number,
    @UploadedFile(
      new ParseFilePipe({
        validators: [
          new MaxFileSizeValidator({ maxSize: 2 * 1024 * 1024 }), // 2 МБ
        ],
      }),
    )
    file: Express.Multer.File,
    @Body() dto: UpdatePictureWithFileDto,
  ) {
    return this.pictureService.updatePicture(id, file, dto.coworkingId);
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
