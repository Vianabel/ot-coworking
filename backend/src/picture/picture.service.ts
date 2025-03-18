import {BadRequestException, Injectable} from '@nestjs/common';
import {PrismaService} from "../prisma.service";
import {DeletePictureDto, PictureDto, UpdatePictureDto} from "./picture.dto";

@Injectable()
export class PictureService {
    constructor(private readonly prisma:PrismaService) {}

    async getPictures(){
        return this.prisma.picture.findMany()
    }

    async addPicture(dto: PictureDto){
        const existingPicture = await this.prisma.picture.findUnique({
            where:{linkToPicture:dto.linkToPicture}
        })

        if(existingPicture){
            throw new BadRequestException('This picture already exists');
        }

        const picture = await this.prisma.picture.create({
            data:{
                linkToPicture:dto.linkToPicture,
                coworkingId:dto.coworkingId
            }
        })

        return picture
    }

    async updatePicture(dto: UpdatePictureDto) {
        const existingPicture = await this.prisma.picture.findUnique({
            where: { id: dto.id },
        });

        const existingCoworking = await this.prisma.coworking.findUnique({
            where:{id:dto.coworkingId}
        })

        if (!existingPicture) {
            throw new BadRequestException('Picture not found');
        }

        if(!existingCoworking){
            throw new BadRequestException('Coworking not found');
        }


        const duplicatePicture = await this.prisma.picture.findFirst({
            where: {
                linkToPicture: dto.linkToPicture,
                NOT: { id: dto.id },
            },
        });


        if (duplicatePicture) {
            throw new BadRequestException('Duplicate picture');
        }

        const updatedPicture = await this.prisma.picture.update({
            where: { id: dto.id },
            data: {
                linkToPicture: dto.linkToPicture,
                coworkingId: dto.coworkingId,
            },
        });

        return updatedPicture;
    }

    async deletePicture(dto: DeletePictureDto){
        const existingPicture = await this.prisma.picture.findUnique({
            where: { id: dto.id },
        });

        if (!existingPicture) {
            throw new BadRequestException('Picture not found');
        }

        await this.prisma.picture.delete({
            where:{id:dto.id}
        })

        return { message: 'Picture successfully deleted' };
    }


}
