import { BadRequestException, Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../prisma.service';
import { CreateUserDto, LoginUserDto } from './users.dto';
import * as bcrypt from 'bcrypt';
import * as jwt from 'jsonwebtoken';

@Injectable()
export class UsersService {
    private readonly _logger = new Logger(UsersService.name);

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
        });

        if (!existingUser) {
            throw new BadRequestException('Invalid login or password');
        }

        const isPasswordValid = await bcrypt.compare(dto.password, existingUser.password);

        if (!isPasswordValid) {
            throw new BadRequestException('Invalid login or password');
        }

        if (!process.env.JWT_SECRET) {
            throw new Error('JWT_SECRET is not set');
        }

        const accessToken = jwt.sign({ userId: existingUser.id }, process.env.JWT_SECRET, { expiresIn: '1h' });
        const refreshToken = jwt.sign({ userId: existingUser.id }, process.env.JWT_REFRESH_SECRET, { expiresIn: '30d' });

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

            const newAccessToken = jwt.sign({ userId: payload.userId }, process.env.JWT_SECRET, { expiresIn: '1h' });

            return { accessToken: newAccessToken };
        } catch (err) {
            throw new BadRequestException('Invalid or expired refresh token');
        }
    }
}
