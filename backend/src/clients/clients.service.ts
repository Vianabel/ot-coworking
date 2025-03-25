import {BadRequestException, Injectable} from '@nestjs/common';
import {PrismaService} from "../prisma.service";
import {ClientInfoDto} from "./clients.dto";

@Injectable()
export class ClientsService {
    constructor(private readonly prisma:PrismaService) {}

    async editProfile(clientId: string, dto: ClientInfoDto) {

        if (dto.email) {
            const existingEmail = await this.prisma.client.findFirst({
                where: {
                    email: dto.email,
                    NOT: { id: clientId },
                },
            });

            if (existingEmail) {
                throw new BadRequestException('This email is already use');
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
                throw new BadRequestException('This phone number is already use');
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
