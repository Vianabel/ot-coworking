import {BadRequestException, Injectable, NotFoundException} from '@nestjs/common';
import {PrismaService} from "../prisma.service";
import {ClientInfoDto} from "./clients.dto";
import { promises as dns } from 'dns';

async function emailExists(email: string): Promise<boolean> {
    const domain = email.split('@')[1];
    if (!domain) return false;
    try {
        const mxRecords = await dns.resolveMx(domain);
        return mxRecords && mxRecords.length > 0;
    } catch (error) {
        return false;
    }
}

@Injectable()
export class ClientsService {
    constructor(private readonly prisma:PrismaService) {}

    async getProfile(clientId: string) {
        const profile = await this.prisma.client.findUnique({
            where: { id: clientId },
        });

        console.log(clientId)

        if (!profile) {
            throw new NotFoundException('Профиль не найден');
        }
        return profile;
    }

    async editProfile(clientId: string, dto: ClientInfoDto) {
        if (dto.email) {
            const isEmailValid = await emailExists(dto.email);
            if (!isEmailValid) {
                throw new BadRequestException('Введённый email недоступен или не существует');
            }

            const existingEmail = await this.prisma.client.findFirst({
                where: {
                    email: dto.email,
                    NOT: { id: clientId },
                },
            });
            if (existingEmail) {
                throw new BadRequestException('Этот email уже используется');
            }
        }

        if (dto.phoneNumber) {
            const existingPhoneNumber = await this.prisma.client.findFirst({
                where: {
                    phoneNumber: dto.phoneNumber,
                    NOT: { id: clientId },
                },
            });
            if (existingPhoneNumber) {
                throw new BadRequestException('Этот номер телефона уже используется');
            }
        }

        const updatedClient = await this.prisma.client.update({
            where: { id: clientId },
            data: {
                firstName: dto.firstName || undefined,
                lastName: dto.lastName || undefined,
                email: dto.email || undefined,
                phoneNumber: dto.phoneNumber || undefined,
            },
        });

        return updatedClient;
    }
}
