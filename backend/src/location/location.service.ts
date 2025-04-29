import { BadRequestException, Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma.service';
import { CreateLocationDto, UpdateLocationDto } from './location.dto';

@Injectable()
export class LocationService {
    constructor(private readonly prisma: PrismaService) {}

    async getAllLocations(){
        return this.prisma.location.findMany();
    }

    async getLocationById(id: number) {
        const location = await this.prisma.location.findUnique({
            where: { id },
        });

        if (!location) {
            throw new BadRequestException('Location not found');
        }

        return location;
    }

    async getFreeLocations() {
        return this.prisma.location.findMany({
            where: {
                Coworking: null
            }
        });
    }


    async addLocation(dto: CreateLocationDto) {
        const existingLocation = await this.prisma.location.findUnique({
            where: { addres: dto.addres },
        });

        if (existingLocation) {
            throw new BadRequestException('Location with this address already exists');
        }

        const location = await this.prisma.location.create({
            data: {
                latitude: dto.latitude,
                longitude: dto.longitude,
                addres: dto.addres,
            },
        });

        return location;
    }

    async updateLocation(id: number, dto: UpdateLocationDto) {
        const existingLocation = await this.prisma.location.findUnique({
            where: { id },
        });

        if (!existingLocation) {
            throw new BadRequestException('Location not found');
        }

        const duplicateLocation = await this.prisma.location.findUnique({
            where: { addres: dto.addres },
        });

        if (duplicateLocation && duplicateLocation.id !== id) {
            throw new BadRequestException('Location with this address already exists');
        }

        const updatedLocation = await this.prisma.location.update({
            where: { id },
            data: {
                latitude: dto.latitude,
                longitude: dto.longitude,
                addres: dto.addres,
            },
        });

        return updatedLocation;
    }

    async deleteLocation(id: number) {
        const existingLocation = await this.prisma.location.findUnique({
            where: { id },
        });

        if (!existingLocation) {
            throw new BadRequestException('Location not found');
        }

        await this.prisma.location.delete({
            where: { id },
        });

        return { message: 'Location successfully deleted' };
    }
}
