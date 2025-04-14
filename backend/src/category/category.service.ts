import {BadRequestException, Body, Injectable} from '@nestjs/common';
import {PrismaService} from "../prisma.service";
import {CreateCategoryDto, UpdateCategoryDto} from "./category.dto";

@Injectable()
export class CategoryService {
    constructor(private readonly prisma:PrismaService) {}

    async getAllCategory(){
        return this.prisma.category.findMany()
    }

    async getCategoryById(id:number){
        return this.prisma.category.findUnique({
            where:{id:id}
            }
        )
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

    async updateCategory(id:number, dto: UpdateCategoryDto) {
        const existingCategory = await this.prisma.category.findUnique({
            where: { id: id },
        });

        if (!existingCategory) {
            throw new BadRequestException('Category not found');
        }

        const duplicateCategory = await this.prisma.category.findUnique({
            where:{name:dto.name}
        })

        if(duplicateCategory){
            throw new BadRequestException('This category already exists');
        }

        const updatedCategory = await this.prisma.category.update({
            where: { id: id },
            data: {
                name: dto.name,
            },
        });

        return updatedCategory;
    }

    async deleteCategory(id:number){
        const existingCategory = await this.prisma.category.findUnique({
            where: { id:id },
        });

        if (!existingCategory) {
            throw new BadRequestException('Category not found');
        }

        await this.prisma.category.delete({
            where: { id: id },
        });

        return { message: 'Category successfully deleted' };
    }

}
