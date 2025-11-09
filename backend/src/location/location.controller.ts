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
} from "@nestjs/common";
import { LocationService } from "./location.service";
import { CreateLocationDto, UpdateLocationDto } from "../dto/location.dto";
import { ApiBody, ApiOperation, ApiResponse, ApiTags } from "@nestjs/swagger";

@ApiTags("locations")
@Controller("locations")
export class LocationController {
  constructor(private readonly locationService: LocationService) {}

  @Get("/")
  @ApiOperation({ summary: "Получить список локаций с пагинацией" })
  @ApiResponse({ status: 200, description: "Список локаций успешно получен" })
  @ApiResponse({ status: 400, description: "Ошибка валидации параметров пагинации" })
  async getAllLocations(@Query("page") page: number = 1, @Query("limit") limit: number = 8) {
    return this.locationService.getAllLocations(page, limit);
  }

  @Get("/all")
  @ApiOperation({ summary: "Получить все локации (для поиска)" })
  @ApiResponse({ status: 200, description: "Список всех локаций успешно получен" })
  async getAllLocationsWithoutPagination() {
    return this.locationService.getAllLocationsWithoutPagination();
  }

  @Get("/free/:coworkingId")
  @ApiOperation({ summary: "Получить свободные локации и текущую локацию коворкинга" })
  @ApiResponse({ status: 200, description: "Список свободных локаций успешно получен" })
  @ApiResponse({ status: 404, description: "Коворкинг с таким ID не найден" })
  async getFreeLocations(@Param("coworkingId", new ParseIntPipe()) coworkingId: number) {
    return this.locationService.getFreeLocations(coworkingId);
  }

  @Get("/free-new")
  @ApiOperation({ summary: "Получить свободные локации для нового коворкинга" })
  @ApiResponse({ status: 200, description: "Список свободных локаций успешно получен" })
  async getFreeLocationsForNew() {
    return this.locationService.getFreeLocationsForNew();
  }

  @Get("/:id")
  @ApiOperation({ summary: "Получить локацию по ID" })
  @ApiResponse({ status: 200, description: "Локация успешно найдена" })
  @ApiResponse({ status: 404, description: "Локация с таким ID не найдена" })
  async getLocationById(@Param("id", new ParseIntPipe()) id: number) {
    return this.locationService.getLocationById(id);
  }

  @Post("/")
  @UsePipes(new ValidationPipe())
  @ApiOperation({ summary: "Добавить новую локацию" })
  @ApiBody({ type: CreateLocationDto })
  @ApiResponse({ status: 201, description: "Локация успешно создана" })
  @ApiResponse({ status: 400, description: "Ошибка валидации данных" })
  async addLocation(@Body() dto: CreateLocationDto) {
    return this.locationService.addLocation(dto);
  }

  @Put("/:id")
  @UsePipes(new ValidationPipe())
  @ApiOperation({ summary: "Обновить локацию по ID" })
  @ApiBody({ type: UpdateLocationDto })
  @ApiResponse({ status: 200, description: "Локация успешно обновлена" })
  @ApiResponse({ status: 400, description: "Ошибка валидации данных" })
  @ApiResponse({ status: 404, description: "Локация с таким ID не найдена" })
  async updateLocation(
    @Param("id", new ParseIntPipe()) id: number,
    @Body() dto: UpdateLocationDto,
  ) {
    return this.locationService.updateLocation(id, dto);
  }

  @Delete("/:id")
  @ApiOperation({ summary: "Удалить локацию по ID" })
  @ApiResponse({ status: 200, description: "Локация успешно удалена" })
  @ApiResponse({ status: 404, description: "Локация с таким ID не найдена" })
  async deleteLocation(@Param("id", new ParseIntPipe()) id: number) {
    return this.locationService.deleteLocation(id);
  }
}
