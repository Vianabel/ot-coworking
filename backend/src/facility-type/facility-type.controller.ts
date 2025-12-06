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
import { UserRole } from '../decorators/user-role.decorator';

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
    @Query('categoryId') categoryId?: number,
    @UserRole() userRole?: string,
  ) {
    this.logger.info('GET /facility-types - Запрос списка типов оборудования', {
      userRole,
      page,
      limit,
      categoryId,
    });
    return this.facilityTypeService.getFacilityTypes(
      page,
      limit,
      userRole,
      categoryId,
    );
  }

  @Get('/all')
  @LogExecution()
  @ApiOperation({ summary: 'Получить все типы оборудования' })
  @ApiResponse({
    status: 200,
    description: 'Список типов оборудования успешно получен',
  })
  async getAllFacilityTypes(@UserRole() userRole: string) {
    this.logger.info(
      'GET /facility-types/all - Запрос всех типов оборудования',
      { userRole },
    );
    return this.facilityTypeService.getAllFacilityTypes(userRole);
  }

  @Get('/:id')
  @LogExecution()
  @ApiOperation({ summary: 'Получить тип оборудования по ID' })
  @ApiResponse({ status: 200, description: 'Тип оборудования найден' })
  @ApiResponse({
    status: 404,
    description: 'Тип оборудования с таким ID не найден',
  })
  async getFacilityTypeById(
    @Param('id', new ParseIntPipe()) id: number,
    @UserRole() userRole: string,
  ) {
    this.logger.info(
      `GET /facility-types/${id} - Запрос типа оборудования по ID`,
      { userRole },
    );
    return this.facilityTypeService.getFacilityTypeById(id, userRole);
  }

  @Post()
  @LogExecution()
  @UsePipes(new ValidationPipe())
  @ApiOperation({ summary: 'Добавить новый тип оборудования' })
  @ApiBody({ type: CreateFacilityTypeDto })
  @ApiResponse({ status: 201, description: 'Тип оборудования успешно создан' })
  @ApiResponse({ status: 400, description: 'Ошибка валидации данных' })
  async createFacilityType(
    @Body() dto: CreateFacilityTypeDto,
    @UserRole() userRole: string,
  ) {
    this.logger.info(
      'POST /facility-types - Создание нового типа оборудования',
      {
        userRole,
        dto: sanitizeDto(dto),
      },
    );
    return this.facilityTypeService.createFacilityType(dto, userRole);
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
    @UserRole() userRole: string,
  ) {
    this.logger.info(
      `PUT /facility-types/${id} - Обновление типа оборудования`,
      {
        userRole,
        id,
        dto: sanitizeDto(dto),
      },
    );
    return this.facilityTypeService.updateFacilityType(id, dto, userRole);
  }

  @Delete('/:id')
  @LogExecution()
  @ApiOperation({ summary: 'Удалить тип оборудования по ID' })
  @ApiResponse({ status: 200, description: 'Тип оборудования успешно удалён' })
  @ApiResponse({
    status: 404,
    description: 'Тип оборудования с таким ID не найден',
  })
  async deleteFacilityType(
    @Param('id', new ParseIntPipe()) id: number,
    @UserRole() userRole: string,
  ) {
    this.logger.info(
      `DELETE /facility-types/${id} - Удаление типа оборудования`,
      { userRole },
    );
    return this.facilityTypeService.deleteFacilityType(id, userRole);
  }

  @Get('/coworking/:id')
  @LogExecution()
  @ApiOperation({ summary: 'Получить типы оборудования по ID коворкинга' })
  @ApiResponse({
    status: 200,
    description: 'Список типов оборудования для коворкинга успешно получен',
  })
  getFacilityTypesByCoworkingId(
    @Param('id', ParseIntPipe) id: number,
    @UserRole() userRole: string,
  ) {
    this.logger.info(
      `GET /facility-types/coworking/${id} - Запрос оборудования коворкинга`,
      { userRole },
    );
    return this.facilityTypeService.getFacilityTypesByCoworkingId(id, userRole);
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
  addFacilityToCoworking(
    @Body() dto: AddFacilityToCoworkingDto,
    @UserRole() userRole: string,
  ) {
    this.logger.info(
      'POST /facility-types/coworking - Добавление оборудования к коворкингу',
      {
        userRole,
        dto: sanitizeDto(dto),
      },
    );
    return this.facilityTypeService.addFacilityToCoworking(dto, userRole);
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
  updateFacilityQuantity(
    @Body() dto: UpdateFacilityQuantityDto,
    @UserRole() userRole: string,
  ) {
    this.logger.info(
      'PUT /facility-types/coworking/quantity - Обновление количества оборудования',
      {
        userRole,
        dto: sanitizeDto(dto),
      },
    );
    return this.facilityTypeService.updateFacilityQuantity(dto, userRole);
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
    @UserRole() userRole: string,
  ) {
    this.logger.info(
      `DELETE /facility-types/coworking/${coworkingId}/${facilityTypeId} - Удаление оборудования из коворкинга`,
      {
        userRole,
        coworkingId,
        facilityTypeId,
      },
    );

    return this.facilityTypeService.deleteFacilityFromCoworking(
      coworkingId,
      facilityTypeId,
      userRole,
    );
  }
}
