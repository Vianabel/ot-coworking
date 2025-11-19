import {
  Body,
  Controller,
  Get,
  Post,
  Put,
  Param,
  ParseIntPipe,
  Delete,
  Req,
  Query,
  ValidationPipe,
  UsePipes,
} from '@nestjs/common';
import { CoworkingService } from '../services/coworking.service';
import { CreateCoworkingDto, UpdateCoworkingDto } from '../dto/coworking.dto';
import { ApiBody, ApiOperation, ApiResponse } from '@nestjs/swagger';

@Controller('coworkings')
export class CoworkingController {
  constructor(private readonly coworkingService: CoworkingService) {}

  @Get('/filter')
  @ApiOperation({
    summary: 'Получить список коворкингов с фильтрами и пагинацией',
  })
  @ApiResponse({
    status: 200,
    description: 'Список коворкингов успешно получен',
  })
  @ApiResponse({
    status: 400,
    description: 'Ошибка валидации параметров запроса',
  })
  async getFilteredCoworkings(
    @Query('capacity') capacity?: string,
    @Query('minPrice') minPrice?: string,
    @Query('maxPrice') maxPrice?: string,
    @Query('city') city?: string,
    @Query('categoryId') categoryId?: string,
    @Query('facilityTypeIds') facilityTypeIds?: string,
    @Query('status') status?: string,
    @Query('sort') sort?: string,
    @Query('page') page: string = '1',
    @Query('limit') limit: string = '12',
  ) {
    const parsedFilters = {
      capacity: capacity ? parseInt(capacity, 10) : undefined,
      minPrice: minPrice ? parseFloat(minPrice) : undefined,
      maxPrice: maxPrice ? parseFloat(maxPrice) : undefined,
      city,
      categoryId: categoryId ? parseInt(categoryId, 10) : undefined,
      facilityTypeIds: facilityTypeIds
        ? facilityTypeIds.split(',').map(Number)
        : [],
      status: status === 'true' ? true : status === 'false' ? false : undefined,
      sort,
      page: parseInt(page, 10) || 1,
      limit: parseInt(limit, 10) || 12,
    };

    if (isNaN(parsedFilters.page) || parsedFilters.page < 1)
      parsedFilters.page = 1;
    if (isNaN(parsedFilters.limit) || parsedFilters.limit < 1)
      parsedFilters.limit = 12;

    return this.coworkingService.getFilteredCoworkings(
      parsedFilters,
      parsedFilters.page,
      parsedFilters.limit,
    );
  }

  @Get('/')
  @ApiOperation({ summary: 'Получить список коворкингов с пагинацией' })
  @ApiResponse({
    status: 200,
    description: 'Список коворкингов успешно получен',
  })
  @ApiResponse({
    status: 400,
    description: 'Ошибка валидации параметров пагинации',
  })
  async getAllCoworkings(
    @Query('page', ParseIntPipe) page: number = 1,
    @Query('limit', ParseIntPipe) limit: number = 12,
  ) {
    return this.coworkingService.getAllCoworkings(page, limit);
  }

  @Get('/all')
  @ApiOperation({ summary: 'Получить все коворкинги (для поиска)' })
  @ApiResponse({
    status: 200,
    description: 'Список коворкингов успешно получен',
  })
  async getAllCoworkingsWithoutPagination() {
    return this.coworkingService.getAllCoworkingsWithoutPagination();
  }

  @Get('/:id')
  @ApiOperation({ summary: 'Получить коворкинг по ID' })
  @ApiResponse({ status: 200, description: 'Коворкинг найден' })
  @ApiResponse({ status: 404, description: 'Коворкинг с таким ID не найден' })
  async getCoworkingById(@Param('id', new ParseIntPipe()) id: number) {
    return this.coworkingService.getCoworkingById(id);
  }

  @Post('/')
  @UsePipes(new ValidationPipe({ transform: true }))
  @ApiOperation({ summary: 'Добавить новый коворкинг' })
  @ApiBody({ type: CreateCoworkingDto })
  @ApiResponse({ status: 201, description: 'Коворкинг успешно создан' })
  @ApiResponse({
    status: 400,
    description: 'Ошибка валидации данных коворкинга',
  })
  @ApiResponse({
    status: 403,
    description: 'Недостаточно прав для создания коворкинга',
  })
  async addCoworking(@Req() req: any, @Body() dto: CreateCoworkingDto) {
    const roleId = req.user.id;
    return this.coworkingService.addCoworking(roleId, dto);
  }

  @Post('/:id/copy')
  @ApiOperation({ summary: 'Создать копию коворкинга' })
  @ApiResponse({ status: 201, description: 'Копия коворкинга создана' })
  @ApiResponse({ status: 404, description: 'Коворкинг с таким ID не найден' })
  async copyCoworking(
    @Param('id', new ParseIntPipe()) id: number,
    @Body() body: { locationId: number },
  ) {
    return this.coworkingService.copyCoworking(id, body.locationId);
  }

  @Put('/:id')
  @UsePipes(new ValidationPipe({ transform: true }))
  @ApiOperation({ summary: 'Обновить данные коворкинга по ID' })
  @ApiBody({ type: UpdateCoworkingDto })
  @ApiResponse({ status: 200, description: 'Коворкинг успешно обновлён' })
  @ApiResponse({
    status: 400,
    description: 'Ошибка валидации данных коворкинга',
  })
  @ApiResponse({ status: 404, description: 'Коворкинг с таким ID не найден' })
  @ApiResponse({
    status: 403,
    description: 'Недостаточно прав для обновления коворкинга',
  })
  async updateCoworking(
    @Param('id', new ParseIntPipe()) id: number,
    @Body() dto: UpdateCoworkingDto,
  ) {
    return this.coworkingService.updateCoworking(id, dto);
  }

  @Delete('/:id')
  @ApiOperation({ summary: 'Удалить коворкинг по ID' })
  @ApiResponse({ status: 200, description: 'Коворкинг успешно удалён' })
  @ApiResponse({ status: 404, description: 'Коворкинг с таким ID не найден' })
  @ApiResponse({
    status: 403,
    description: 'Недостаточно прав для удаления коворкинга',
  })
  async deleteCoworking(@Param('id', new ParseIntPipe()) id: number) {
    return this.coworkingService.deleteCoworking(id);
  }
}
