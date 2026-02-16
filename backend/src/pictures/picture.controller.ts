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
  UploadedFiles,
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
import { FileInterceptor, FilesInterceptor } from '@nestjs/platform-express';
import { PinoLogger } from 'nestjs-pino';
import { LogExecution } from '../decorators/log.decorator';
import { sanitizeDto } from '../utils/sanitize.util';
import { UserRole } from '../decorators/user-role.decorator';

@ApiTags('pictures')
@Controller('pictures')
export class PictureController {
  constructor(
    private readonly pictureService: PictureService,
    private readonly logger: PinoLogger,
  ) {
    logger.setContext(PictureController.name);
  }

  @Get('/:id')
  @LogExecution()
  @ApiOperation({ summary: 'Получить картинку по её ID' })
  @ApiResponse({ status: 200, description: 'Картинка успешно найдена' })
  @ApiResponse({ status: 404, description: 'Картинка с таким ID не найдена' })
  async getPictureByPictureId(
    @Param('id', ParseIntPipe) pictureId: number,
    @UserRole() userRole: string,
  ) {
    this.logger.info(`GET /pictures/${pictureId} - Запрос картинки по ID`, {
      userRole,
    });
    return this.pictureService.getPictureById(pictureId, userRole);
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
        validators: [new MaxFileSizeValidator({ maxSize: 2 * 1024 * 1024 })],
      }),
    )
    file: Express.Multer.File,
    @Body() dto: UploadPictureDto,
    @UserRole() userRole: string,
  ) {
    const coworkingIdNum = Number(dto.coworkingId);
    if (isNaN(coworkingIdNum)) {
      throw new BadRequestException('Invalid coworkingId');
    }

    return this.pictureService.addPicture(file, coworkingIdNum, userRole);
  }

  @Put('/:id')
  @LogExecution()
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
        validators: [new MaxFileSizeValidator({ maxSize: 2 * 1024 * 1024 })],
      }),
    )
    file: Express.Multer.File,
    @Body() dto: UpdatePictureWithFileDto,
    @UserRole() userRole: string,
  ) {
    this.logger.info(`PUT /pictures/${id} - Обновление картинки`, {
      pictureId: id,
      coworkingId: dto.coworkingId,
      userRole,
      fileInfo: {
        originalname: file.originalname,
        mimetype: file.mimetype,
        size: file.size,
      },
      dto: sanitizeDto(dto),
    });
    return this.pictureService.updatePicture(
      id,
      file,
      dto.coworkingId,
      userRole,
    );
  }

  @Delete('/:id')
  @LogExecution()
  @ApiOperation({ summary: 'Удалить картинку из коворкинга по ID' })
  @ApiBody({ type: DeletePictureDto })
  @ApiResponse({ status: 200, description: 'Картинка успешно удалена' })
  @ApiResponse({ status: 404, description: 'Картинка с таким ID не найдена' })
  async deletePicture(
    @Param('id', ParseIntPipe) id: number,
    @UserRole() userRole: string,
  ) {
    this.logger.info(`DELETE /pictures/${id} - Удаление картинки`, {
      userRole,
    });
    return this.pictureService.deletePicture(id, userRole);
  }

  @Post('bulk')
  @UseInterceptors(FilesInterceptor('images', 10))
  @ApiOperation({ summary: 'Добавить несколько изображений для коворкинга' })
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        coworkingId: { type: 'number' },
        images: {
          type: 'array',
          items: { type: 'string', format: 'binary' },
          maxItems: 10,
        },
      },
    },
  })
  async addPictures(
    @UploadedFiles() files: Express.Multer.File[],
    @Body('coworkingId') coworkingId: string,
    @UserRole() userRole: string,
  ) {
    const coworkingIdNum = parseInt(coworkingId, 10);
    if (isNaN(coworkingIdNum)) {
      throw new BadRequestException('Invalid coworkingId');
    }
    return this.pictureService.addPictures(files, coworkingIdNum, userRole);
  }
}
