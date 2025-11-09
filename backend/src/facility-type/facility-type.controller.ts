import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseIntPipe,
  Post,
  Put,
  UsePipes,
  ValidationPipe,
} from "@nestjs/common";
import { FacilityTypeService } from "./facility-type.service";
import {
  AddFacilityToCoworkingDto,
  CreateFacilityTypeDto,
  UpdateFacilityQuantityDto,
  UpdateFacilityTypeDto,
} from "../dto/facility-type.dto";
import { ApiBody, ApiOperation, ApiResponse } from "@nestjs/swagger";

@Controller("facility-types")
export class FacilityTypeController {
  constructor(private readonly facilityTypeService: FacilityTypeService) {}

  @Get("/")
  @ApiOperation({ summary: "Получить все типы удобств" })
  @ApiResponse({ status: 200, description: "Список типов удобств успешно получен" })
  async getAllFacilityTypes() {
    return this.facilityTypeService.getAllFacilityTypes();
  }

  @Get("/:id")
  @ApiOperation({ summary: "Получить тип удобства по ID" })
  @ApiResponse({ status: 200, description: "Тип удобства найден" })
  @ApiResponse({ status: 404, description: "Тип удобства с таким ID не найден" })
  async getFacilityTypeById(@Param("id", new ParseIntPipe()) id: number) {
    return this.facilityTypeService.getFacilityTypeById(id);
  }

  @Post("/")
  @UsePipes(new ValidationPipe())
  @ApiOperation({ summary: "Добавить новый тип удобства" })
  @ApiBody({ type: CreateFacilityTypeDto })
  @ApiResponse({ status: 201, description: "Тип удобства успешно создан" })
  @ApiResponse({ status: 400, description: "Ошибка валидации данных" })
  async addFacilityType(@Body() dto: CreateFacilityTypeDto) {
    return this.facilityTypeService.addFacilityType(dto);
  }

  @Put("/:id")
  @UsePipes(new ValidationPipe())
  @ApiOperation({ summary: "Обновить тип удобства по ID" })
  @ApiBody({ type: UpdateFacilityTypeDto })
  @ApiResponse({ status: 200, description: "Тип удобства успешно обновлён" })
  @ApiResponse({ status: 400, description: "Ошибка валидации данных" })
  @ApiResponse({ status: 404, description: "Тип удобства с таким ID не найден" })
  async updateFacilityType(
    @Param("id", new ParseIntPipe()) id: number,
    @Body() dto: UpdateFacilityTypeDto,
  ) {
    return this.facilityTypeService.updateFacilityType(id, dto);
  }

  @Delete("/:id")
  @ApiOperation({ summary: "Удалить тип удобства по ID" })
  @ApiResponse({ status: 200, description: "Тип удобства успешно удалён" })
  @ApiResponse({ status: 404, description: "Тип удобства с таким ID не найден" })
  async deleteFacilityType(@Param("id", new ParseIntPipe()) id: number) {
    return this.facilityTypeService.deleteFacilityType(id);
  }

  @Get("/coworking/:id")
  @ApiOperation({ summary: "Получить типы удобств по ID коворкинга" })
  @ApiResponse({ status: 200, description: "Список типов удобств для коворкинга успешно получен" })
  getByCoworkingId(@Param("id", ParseIntPipe) id: number) {
    return this.facilityTypeService.getFacilityTypesByCoworkingId(id);
  }

  @Post("/coworking")
  @UsePipes(new ValidationPipe())
  @ApiOperation({ summary: "Добавить тип удобства к коворкингу" })
  @ApiBody({ type: AddFacilityToCoworkingDto })
  @ApiResponse({ status: 201, description: "Тип удобства успешно добавлен к коворкингу" })
  @ApiResponse({ status: 400, description: "Ошибка валидации данных" })
  addToCoworking(@Body() dto: AddFacilityToCoworkingDto) {
    return this.facilityTypeService.addFacilityToCoworking(dto);
  }

  @Put("/coworking/quantity")
  @ApiOperation({ summary: "Обновить количество удобств в коворкинге" })
  @ApiBody({ type: UpdateFacilityQuantityDto })
  @ApiResponse({ status: 200, description: "Количество удобств успешно обновлено" })
  @ApiResponse({ status: 400, description: "Ошибка валидации данных" })
  @UsePipes(new ValidationPipe())
  updateQuantity(@Body() dto: UpdateFacilityQuantityDto) {
    return this.facilityTypeService.updateFacilityQuantity(dto);
  }

  @Delete("/coworking/:coworkingId/:facilityTypeId")
  @UsePipes(new ValidationPipe())
  @ApiOperation({ summary: "Удалить тип удобства из коворкинга" })
  @ApiResponse({ status: 200, description: "Тип удобства успешно удалён из коворкинга" })
  @ApiResponse({ status: 404, description: "Тип удобства или коворкинг не найден" })
  async deleteFacilityFromCoworking(
    @Param("coworkingId", ParseIntPipe) coworkingId: number,
    @Param("facilityTypeId", ParseIntPipe) facilityTypeId: number,
  ) {
    return this.facilityTypeService.deleteFacilityFromCoworking(coworkingId, facilityTypeId);
  }
}
