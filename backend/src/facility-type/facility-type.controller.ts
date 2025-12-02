import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseIntPipe,
  Post,
  Put,
  Query,
  UsePipes,
  ValidationPipe,
} from '@nestjs/common';
import { FacilityTypeService } from './facility-type.service';
import {
  AddFacilityToCoworkingDto,
  CreateFacilityTypeDto,
  UpdateFacilityQuantityDto,
  UpdateFacilityTypeDto,
} from '../dto/facility-type.dto';
import { ApiBody, ApiOperation, ApiResponse } from '@nestjs/swagger';
import { PinoLogger } from 'nestjs-pino';
import { LogExecution } from '../decorators/log.decorator';
import { sanitizeDto } from '../utils/sanitize.util';

@Controller('facility-types')
export class FacilityTypeController {
  constructor(
    private readonly facilityTypeService: FacilityTypeService,
    private readonly logger: PinoLogger,
  ) {
    logger.setContext(FacilityTypeController.name);
  }

  @Get()
  @LogExecution()
  @ApiOperation({ summary: 'Получить типы оборудования' })
  @ApiResponse({
    status: 200,
    description: 'Список типов оборудования успешно получен',
  })
  async getFacilityTypes(
    @Query('page') page: number = 1,
    @Query('limit') limit: number = 12,
  ) {
    this.logger.info('GET /facility-types - Запрос списка типов оборудования', {
      page,
      limit,
    });
    return this.facilityTypeService.getFacilityTypes(page, limit);
  }

  @Get('/all')
  @LogExecution()
  @ApiOperation({ summary: 'Получить все типы оборудования' })
  @ApiResponse({
    status: 200,
    description: 'Список типов оборудования успешно получен',
  })
  async getAllFacilityTypes() {
    this.logger.info(
      'GET /facility-types/all - Запрос всех типов оборудования',
    );
    return this.facilityTypeService.getAllFacilityTypes();
  }

  @Get('/:id')
  @LogExecution()
  @ApiOperation({ summary: 'Получить тип оборудования по ID' })
  @ApiResponse({ status: 200, description: 'Тип оборудования найден' })
  @ApiResponse({
    status: 404,
    description: 'Тип оборудования с таким ID не найден',
  })
  async getFacilityTypeById(@Param('id', new ParseIntPipe()) id: number) {
    this.logger.info(
      `GET /facility-types/${id} - Запрос типа оборудования по ID`,
    );
    return this.facilityTypeService.getFacilityTypeById(id);
  }

  @Post()
  @LogExecution()
  @UsePipes(new ValidationPipe())
  @ApiOperation({ summary: 'Добавить новый тип оборудования' })
  @ApiBody({ type: CreateFacilityTypeDto })
  @ApiResponse({ status: 201, description: 'Тип оборудования успешно создан' })
  @ApiResponse({ status: 400, description: 'Ошибка валидации данных' })
  async createFacilityType(@Body() dto: CreateFacilityTypeDto) {
    this.logger.info(
      'POST /facility-types - Создание нового типа оборудования',
      {
        dto: sanitizeDto(dto),
      },
    );
    return this.facilityTypeService.createFacilityType(dto);
  }

  @Put('/:id')
  @LogExecution()
  @UsePipes(new ValidationPipe())
  @ApiOperation({ summary: 'Обновить тип оборудования по ID' })
  @ApiBody({ type: UpdateFacilityTypeDto })
  @ApiResponse({
    status: 200,
    description: 'Тип оборудования успешно обновлён',
  })
  @ApiResponse({ status: 400, description: 'Ошибка валидации данных' })
  @ApiResponse({
    status: 404,
    description: 'Тип оборудования с таким ID не найден',
  })
  async updateFacilityType(
    @Param('id', new ParseIntPipe()) id: number,
    @Body() dto: UpdateFacilityTypeDto,
  ) {
    this.logger.info(
      `PUT /facility-types/${id} - Обновление типа оборудования`,
      {
        id,
        dto: sanitizeDto(dto),
      },
    );
    return this.facilityTypeService.updateFacilityType(id, dto);
  }

  @Delete('/:id')
  @LogExecution()
  @ApiOperation({ summary: 'Удалить тип оборудования по ID' })
  @ApiResponse({ status: 200, description: 'Тип оборудования успешно удалён' })
  @ApiResponse({
    status: 404,
    description: 'Тип оборудования с таким ID не найден',
  })
  async deleteFacilityType(@Param('id', new ParseIntPipe()) id: number) {
    this.logger.info(
      `DELETE /facility-types/${id} - Удаление типа оборудования`,
    );
    return this.facilityTypeService.deleteFacilityType(id);
  }

  @Get('/coworking/:id')
  @LogExecution()
  @ApiOperation({ summary: 'Получить типы оборудования по ID коворкинга' })
  @ApiResponse({
    status: 200,
    description: 'Список типов оборудования для коворкинга успешно получен',
  })
  getFacilityTypesByCoworkingId(@Param('id', ParseIntPipe) id: number) {
    this.logger.info(
      `GET /facility-types/coworking/${id} - Запрос оборудования коворкинга`,
    );
    return this.facilityTypeService.getFacilityTypesByCoworkingId(id);
  }

  @Post('/coworking')
  @LogExecution()
  @UsePipes(new ValidationPipe())
  @ApiOperation({ summary: 'Добавить тип оборудования к коворкингу' })
  @ApiBody({ type: AddFacilityToCoworkingDto })
  @ApiResponse({
    status: 201,
    description: 'Тип оборудования успешно добавлен к коворкингу',
  })
  @ApiResponse({ status: 400, description: 'Ошибка валидации данных' })
  addFacilityToCoworking(@Body() dto: AddFacilityToCoworkingDto) {
    this.logger.info(
      'POST /facility-types/coworking - Добавление оборудования к коворкингу',
      {
        dto: sanitizeDto(dto),
      },
    );
    return this.facilityTypeService.addFacilityToCoworking(dto);
  }

  @Put('/coworking/quantity')
  @LogExecution()
  @ApiOperation({ summary: 'Обновить количество оборудования в коворкинге' })
  @ApiBody({ type: UpdateFacilityQuantityDto })
  @ApiResponse({
    status: 200,
    description: 'Количество оборудования успешно обновлено',
  })
  @ApiResponse({ status: 400, description: 'Ошибка валидации данных' })
  @UsePipes(new ValidationPipe())
  updateFacilityQuantity(@Body() dto: UpdateFacilityQuantityDto) {
    this.logger.info(
      'PUT /facility-types/coworking/quantity - Обновление количества оборудования',
      {
        dto: sanitizeDto(dto),
      },
    );
    return this.facilityTypeService.updateFacilityQuantity(dto);
  }

  @Delete('/coworking/:coworkingId/:facilityTypeId')
  @LogExecution()
  @UsePipes(new ValidationPipe())
  @ApiOperation({ summary: 'Удалить тип оборудования из коворкинга' })
  @ApiResponse({
    status: 200,
    description: 'Тип оборудования успешно удалён из коворкинга',
  })
  @ApiResponse({
    status: 404,
    description: 'Тип оборудования или коворкинг не найден',
  })
  async deleteFacilityFromCoworking(
    @Param('coworkingId', ParseIntPipe) coworkingId: number,
    @Param('facilityTypeId', ParseIntPipe) facilityTypeId: number,
  ) {
    this.logger.info(
      `DELETE /facility-types/coworking/${coworkingId}/${facilityTypeId} - Удаление оборудования из коворкинга`,
      {
        coworkingId,
        facilityTypeId,
      },
    );

    return this.facilityTypeService.deleteFacilityFromCoworking(
      coworkingId,
      facilityTypeId,
    );
  }
}
