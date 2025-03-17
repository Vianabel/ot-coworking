import { Injectable } from '@nestjs/common';
import {PrismaService} from "../prisma.service";
import {ClientInfoDto} from "./clients.dto";

@Injectable()
export class ClientsService {
    constructor(private readonly prisma:PrismaService) {}

    async editProfile(userId: string, dto: ClientInfoDto) {
        const updatedClient = await this.prisma.client.update({
            where: { userId },
            data: {
                firstName: dto.firstName || undefined,
                lastName: dto.lastName || undefined,
                email: dto.email || undefined, //TODO:проверка на уникальность
                phoneNumber: dto.phoneNumber || undefined, //TODO:проверка на уникальность
            },
        });

        return updatedClient;
    }

}
