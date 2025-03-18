import {Body, Controller, Delete, Get, Post, Put, Req, UseGuards} from '@nestjs/common';
import { CategoryService } from './category.service';
import {IsAdminGuard} from "../admin/is-admin.guard";
import {CreateCategoryDto, DeleteCategoryDto, UpdateCategoryDto} from "./category.dto";

@Controller('category')
export class CategoryController {
  constructor(private readonly categoryService: CategoryService) {}

  @Get('/')
  async getAllCategory(){
    return this.categoryService.getAllCategory()
  }

  @Post('/add')
  @UseGuards(IsAdminGuard)
  async addCategory(@Body() dto: CreateCategoryDto){
    return this.categoryService.addCategory(dto)
  }

  @Put('/edit')
  @UseGuards(IsAdminGuard)
  async editCategory(@Body() dto: UpdateCategoryDto){
    return this.categoryService.editCategory(dto)
  }

  @Delete('/delete')
  @UseGuards(IsAdminGuard)
  async deleteCategory(@Body() dto: DeleteCategoryDto){
    return this.categoryService.deleteCategory(dto)
  }

}
