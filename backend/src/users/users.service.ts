import { BadRequestException, Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../prisma.service';
import { CreateUserDto, LoginUserDto } from './users.dto';
import * as bcrypt from 'bcrypt';
import * as jwt from 'jsonwebtoken';

@Injectable()
export class UsersService {
    private readonly _logger = new Logger(UsersService.name);//TODO:logger

    constructor(private readonly prisma: PrismaService) {}

    async register(dto: CreateUserDto) {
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

            await prisma.client.create({
                data: {
                    userId: newUser.id,
                    firstName: null,
                    lastName: null,
                    dateOfRegistration: new Date(),
                    email: null,
                    phoneNumber: null,
                },
            });

            return newUser;
        });

        this._logger.debug('User and Client created successfully');

        return user;
    }


    async login(dto: LoginUserDto) {
        const existingUser = await this.prisma.user.findUnique({
            where: { login: dto.login },
            include: { Client: true, Admin: true },
        });

        if (!existingUser) {
            throw new BadRequestException('Неверный логин или пароль');
        }

        const isPasswordValid = await bcrypt.compare(dto.password, existingUser.password);

        if (!isPasswordValid) {
            throw new BadRequestException('Неверный логин или пароль');
        }

        if (!process.env.JWT_SECRET || !process.env.JWT_REFRESH_SECRET) {
            throw new Error('JWT_SECRET or JWT_REFRESH_SECRET is not set');
        }

        let roleId;
        let role = '';

        if (existingUser.Client) {
            roleId = existingUser.Client.id;
            role = 'client';
        } else if (existingUser.Admin) {
            roleId = existingUser.Admin.id;
            role = 'admin';
        } else {
            throw new BadRequestException('User does not have a valid role');
        }

        const accessToken = jwt.sign(
            { roleId, role },
            process.env.JWT_SECRET,
            { expiresIn: '12h' }
        );

        const refreshToken = jwt.sign(
            { roleId, role },
            process.env.JWT_REFRESH_SECRET,
            { expiresIn: '30d' }
        );

        await this.prisma.refreshToken.create({
            data: {
                token: refreshToken,
                userId: existingUser.id,
            },
        });

        return { accessToken, refreshToken };
    }

    async refreshToken(refreshToken: string) {
        try {
            const payload: any = jwt.verify(refreshToken, process.env.JWT_REFRESH_SECRET);

            const existingToken = await this.prisma.refreshToken.findUnique({
                where: { token: refreshToken },
            });

            if (!existingToken) {
                throw new BadRequestException('Invalid refresh token');
            }

            const user = await this.prisma.user.findUnique({
                where: { id: existingToken.userId },
                include: { Client: true, Admin: true },
            });

            if (!user) {
                throw new BadRequestException('User not found');
            }

            let roleId;
            let role = '';

            if (user.Client) {
                roleId = user.Client.id;
                role = 'client';
            } else if (user.Admin) {
                roleId = user.Admin.id;
                role = 'admin';
            } else {
                throw new BadRequestException('User does not have a valid role');
            }

            const newAccessToken = jwt.sign(
                { roleId, role },
                process.env.JWT_SECRET,
                { expiresIn: '1h' },
            );

            return { accessToken: newAccessToken };
        } catch (err) {
            throw new BadRequestException('Invalid or expired refresh token');
        }
    }

    async logout(roleId: string, role: string) {
        let userId: string;

        if (role === 'client') {
            const client = await this.prisma.client.findUnique({
                where: { id: roleId },
            });

            if (!client) {
                throw new BadRequestException('Client not found');
            }

            userId = client.userId;
        } else if (role === 'admin') {
            const admin = await this.prisma.admin.findUnique({
                where: { id: roleId },
            });

            if (!admin) {
                throw new BadRequestException('Admin not found');
            }

            userId = admin.userId;
        } else {
            throw new BadRequestException('Invalid role');
        }

        await this.prisma.refreshToken.deleteMany({
            where: { userId },
        });

        return { message: 'Successfully logged out' };
    }

}
