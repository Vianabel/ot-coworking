import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseIntPipe,
  Post,
  Put,
  Req,
  UseGuards, UsePipes,
  ValidationPipe
} from '@nestjs/common';
import { CategoryService } from './category.service';
import {IsAdminGuard} from "../admin/is-admin.guard";
import {CreateCategoryDto, UpdateCategoryDto} from "./category.dto";
import {ApiOperation} from "@nestjs/swagger";

@Controller('categories')
export class CategoryController {
  constructor(private readonly categoryService: CategoryService) {}

  @Get('/')
  @ApiOperation({summary:'Get all categories'})
  async getAllCategory(){
    return this.categoryService.getAllCategory()
  }

  @Get('/:id')
  @ApiOperation({summary:'Get all categories'})
  async getCategoryById(@Param('id', new ParseIntPipe()) id: number){
    return this.categoryService.getCategoryById(id)
  }

  @Post('/')
  @UseGuards(IsAdminGuard)
  @UsePipes(new ValidationPipe())
  @ApiOperation({summary:'Add category'})
  async addCategory(@Body() dto: CreateCategoryDto){
    return this.categoryService.addCategory(dto)
  }

  @Put('/:id')
  @UseGuards(IsAdminGuard)
  @UsePipes(new ValidationPipe())
  @ApiOperation({summary:'Update category'})
  async updateCategory(@Param('id', new ParseIntPipe()) id: number, @Body() dto: UpdateCategoryDto){
    return this.categoryService.updateCategory(id, dto)
  }

  @Delete('/:id')
  @UseGuards(IsAdminGuard)
  @ApiOperation({summary:'Delete category'})
  async deleteCategory(@Param('id', new ParseIntPipe()) id: number){
    return this.categoryService.deleteCategory(id)
  }
}
