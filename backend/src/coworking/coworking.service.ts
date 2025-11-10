import { BadRequestException, Injectable } from '@nestjs/common';
import { CreateCoworkingDto, UpdateCoworkingDto } from '../dto/coworking.dto';
import { Prisma } from '@prisma/client';
import { CoworkingRepository } from '../repositories/coworking.repository';

@Injectable()
export class CoworkingService {
  constructor(private readonly coworkingRepository: CoworkingRepository) {}

  async getAllCoworkings(page: number = 1, limit: number = 12) {
    const skip = (page - 1) * limit;
    const take = limit;

    const { coworkings, totalCount } =
      await this.coworkingRepository.getWithPagination(skip, take);

    return {
      data: coworkings,
      total: totalCount,
      page,
      totalPages: Math.ceil(totalCount / limit),
    };
  }

  async getAllCoworkingsWithoutPagination() {
    return this.coworkingRepository.getAll();
  }

  async getCoworkingById(id: number) {
    const coworking = await this.coworkingRepository.getByIdWithPicture(id);

    if (!coworking) {
      throw new BadRequestException('Coworking not found');
    }

    return coworking;
  }

  async addCoworking(roleId: string, dto: CreateCoworkingDto) {
    return await this.coworkingRepository.create(roleId, dto);
  }

  async updateCoworking(id: number, dto: UpdateCoworkingDto) {
    const existingCoworking = await this.coworkingRepository.getById(id);

    if (!existingCoworking) {
      throw new BadRequestException('Коворкинг не найден');
    }

    try {
      return await this.coworkingRepository.update(id, dto);
    } catch (e) {
      console.error('Ошибка при обновлении коворкинга:', e);
      throw new BadRequestException('Ошибка при обновлении коворкинга');
    }
  }

  async deleteCoworking(id: number) {
    const existingCoworking = await this.coworkingRepository.getById(id);

    if (!existingCoworking) {
      throw new BadRequestException('Coworking not found');
    }

    await this.coworkingRepository.delete(id);

    return { message: 'Coworking successfully deleted' };
  }

  async getFilteredCoworkings(
    filters: {
      capacity?: number;
      minPrice?: number;
      maxPrice?: number;
      city?: string;
      categoryId?: number;
      facilityTypeIds?: number[];
      status?: boolean;
      sort?: string;
    },
    page = 1,
    limit = 12,
  ) {
    if (isNaN(page) || page < 1) page = 1;
    if (isNaN(limit) || limit < 1) limit = 12;

    const skip = (page - 1) * limit;
    const take = limit;

    const where: Prisma.CoworkingWhereInput = {};

    if (filters.capacity && filters.capacity > 0) {
      where.capacity = { gte: filters.capacity };
    }

    if (filters.city) {
      where.Location = {
        city: {
          equals: filters.city,
          mode: 'insensitive',
        },
      };
    }

    if (filters.categoryId && filters.categoryId > 0) {
      where.categoryId = filters.categoryId;
    }

    if (filters.minPrice != null || filters.maxPrice != null) {
      where.price = {
        ...(filters.minPrice != null && { gte: filters.minPrice }),
        ...(filters.maxPrice != null && { lte: filters.maxPrice }),
      };
    }

    if (filters.facilityTypeIds?.length) {
      where.AND = filters.facilityTypeIds.map((ftId) => ({
        Facilities: { some: { facilityTypeId: ftId } },
      }));
    }

    if (filters.status !== undefined) {
      where.status = filters.status;
    }

    let orderBy: any = {};
    switch (filters.sort) {
      case 'rating_desc':
        orderBy = {
          Feedback: { _avg: { rating: 'desc' } },
        };
        break;
      case 'capacity_desc':
        orderBy = { capacity: 'desc' };
        break;
      case 'price_asc':
        orderBy = { price: 'asc' };
        break;
      case 'price_desc':
        orderBy = { price: 'desc' };
        break;
      default:
        orderBy = {};
    }

    const include = {
      Pictures: true,
      Location: true,
      Category: true,
      Facilities: {
        include: {
          FacilityType: {
            include: { FacilityCategory: true, Properties: true },
          },
        },
      },
      Feedback: filters.sort === 'rating_desc' ? true : false,
    };

    const { data, total } = await this.coworkingRepository.findFiltered(
      where,
      skip,
      take,
      orderBy,
      include,
    );

    return {
      data,
      total,
      page,
      totalPages: Math.ceil(total / limit),
    };
  }
}
