import {BadRequestException, Injectable, NotFoundException} from '@nestjs/common';
import { PrismaService } from '../prisma.service';
import { CreateLocationDto, UpdateLocationDto } from './location.dto';
import axios from "axios";

@Injectable()
export class LocationService {
    constructor(private readonly prisma: PrismaService) {}

    async getAllLocations(page: number = 1, limit: number = 8) {
        const skip = (page - 1) * limit;
        const take = limit;

        const [locations, totalCount] = await Promise.all([
            this.prisma.location.findMany({
                skip,
                take,
            }),
            this.prisma.location.count()
        ]);

        return {
            data: locations,
            total: totalCount,
            page,
            totalPages: Math.ceil(totalCount / limit),
        };
    }

    async getAllLocationsWithoutPagination() {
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

    async getFreeLocations(coworkingId: number) {
        const freeLocations = await this.prisma.location.findMany({
            where: {
                Coworking: null
            }
        });

        const currentCoworking = await this.prisma.coworking.findUnique({
            where: { id: coworkingId },
            include: { Location: true }
        });

        if (!currentCoworking) {
            throw new NotFoundException('Coworking not found');
        }

        const currentLocation = currentCoworking.Location;

        const isCurrentLocationFree = freeLocations.some(loc => loc.id === currentLocation.id);
        if (isCurrentLocationFree) {
            return freeLocations;
        }

        return [...freeLocations, currentLocation];
    }

    async getFreeLocationsForNew(){
        const freeLocations = await this.prisma.location.findMany({
            where: {
                Coworking: null
            }
        });
        return freeLocations;
    }

    private async geocodeAddress(address: string): Promise<{ lat: number; lon: number }> {
        try {
            const response = await axios.get('https://nominatim.openstreetmap.org/search', {
                params: {
                    q: address,
                    format: 'json',
                    limit: 1
                }
            });

            if (response.data.length === 0) throw new Error('Address not found');

            return {
                lat: parseFloat(response.data[0].lat),
                lon: parseFloat(response.data[0].lon)
            };
        } catch (error) {
            throw new Error('Geocoding failed');
        }
    }

    async addLocation(dto: CreateLocationDto) {
        try{
            const existingLocation = await this.prisma.location.findFirst({
                where: {
                    AND: [
                        { country: dto.country },
                        { city: dto.city },
                        { street: dto.street },
                        { latitude: dto.latitude },
                        { longitude: dto.longitude },
                    ]
                }
            });

            if (existingLocation) {
                throw new BadRequestException('Location with this address already exists');
            }

            return this.prisma.location.create({
                data: dto
            });
        }
        catch (error) {
            console.error('Location creation error:', error);
            throw error;
        }
    }

    async updateLocation(id: number, dto: UpdateLocationDto) {
        try{
            const existingLocation = await this.prisma.location.findUnique({
                where: { id },
            });

            if (!existingLocation) {
                throw new BadRequestException('Location not found');
            }

            const duplicateLocation = await this.prisma.location.findFirst({
                where: {
                    AND: [
                        { country: dto.country },
                        { city: dto.city },
                        { street: dto.street },
                        { latitude: dto.latitude },
                        { longitude: dto.longitude },
                    ]
                }
            });

            if (duplicateLocation && duplicateLocation.id !== id) {
                throw new BadRequestException('Location with this address already exists');
            }

            const updatedLocation = await this.prisma.location.update({
                where: { id },
                data : dto,
            });

            return updatedLocation;
        }
        catch (error) {
            console.error('Location creation error:', error);
            throw error;
        }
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
