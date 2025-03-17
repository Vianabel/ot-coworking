import {BadRequestException, ForbiddenException, Injectable} from '@nestjs/common';
import {PrismaService} from "../prisma.service";
import * as bcrypt from 'bcrypt';
import {CreateAdminDto} from "./admin.dto";

@Injectable()
export class AdminService {
    constructor(private readonly prisma:PrismaService) {}

    async isAdmin(userId: string): Promise<boolean> {
        const admin = await this.prisma.admin.findUnique({
            where: { userId },
        });
        return !!admin;
    }

    async createAdmin(userId: string, dto: CreateAdminDto) {
        const isAdmin = await this.isAdmin(userId);
        if (!isAdmin) {
            throw new ForbiddenException('Only administrators can create other administrators');
        }

        const existingUser = await this.prisma.user.findUnique({
            where: { login: dto.login },
        });

        if (existingUser) {
            throw new BadRequestException('User with this login already exists');
        }

        const hashedPassword = await bcrypt.hash(dto.password, 10);

        const user = await this.prisma.$transaction(async (prisma) => {
            const newUser = await prisma.user.create({
                data: {
                    login: dto.login,
                    password: hashedPassword,
                },
            });

            await prisma.admin.create({
                data: {
                    userId: newUser.id,
                    firstName: dto.firstName,
                    lastName: dto.lastName,
                    hireDate: new Date(),
                },
            });
            return newUser;
        });
        return user;
    }

    async deleteAdmin(currentAdminId: string, targetAdminId: string) {
        const isAdmin = await this.isAdmin(currentAdminId);
        if (!isAdmin) {
            throw new ForbiddenException('Only administrators can delete other administrators');
        }

        const targetAdmin = await this.prisma.admin.findUnique({
            where: { userId: targetAdminId },
        });

        if (!targetAdmin) {
            throw new BadRequestException('The user is not an administrator');
        }

        const result = await this.prisma.$transaction(async (prisma) => {
            await prisma.admin.delete({
                where: { userId: targetAdminId },
            });

            await prisma.user.delete({
                where: { id: targetAdminId },
            });
        });

        return { message: 'Administrator successfully deleted' };
    }

}
