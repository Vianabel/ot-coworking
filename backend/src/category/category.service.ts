import {BadRequestException, Body, Injectable} from '@nestjs/common';
import {PrismaService} from "../prisma.service";
import {CreateCategoryDto, DeleteCategoryDto, UpdateCategoryDto} from "./category.dto";

@Injectable()
export class CategoryService {
    constructor(private readonly prisma:PrismaService) {}

    async getAllCategory(){
        return this.prisma.category.findMany()
    }

    async addCategory(dto: CreateCategoryDto){
        const existingCategory = await this.prisma.category.findUnique({
            where:{name:dto.name},
        })

        if (existingCategory) {
            throw new BadRequestException('This category already exists');
        }

        const category = await this.prisma.category.create({
            data:{name:dto.name},
        })

        return category;
    }

    async editCategory(dto: UpdateCategoryDto) {
        const existingCategory = await this.prisma.category.findUnique({
            where: { name: dto.name },
        });

        if (!existingCategory) {
            throw new BadRequestException('Category not found');
        }

        if(dto.name === dto.newName){
            throw new BadRequestException('This category already exists');
        }

        const updatedCategory = await this.prisma.category.update({
            where: { id: existingCategory.id },
            data: {
                name: dto.newName || existingCategory.name,
            },
        });

        return updatedCategory;
    }

    async deleteCategory(dto: DeleteCategoryDto){
        const existingCategory = await this.prisma.category.findUnique({
            where: { name: dto.name },
        });

        if (!existingCategory) {
            throw new BadRequestException('Category not found');
        }

        await this.prisma.category.delete({
            where: { id: existingCategory.id },
        });

        return { message: 'Category successfully deleted' };
    }

}
