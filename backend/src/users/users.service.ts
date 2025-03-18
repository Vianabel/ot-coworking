import {BadRequestException, Injectable, Logger} from '@nestjs/common';
import {PrismaService} from "../prisma.service";
import {CreateUserDto, LoginUserDto} from "./users.dto";
import * as bcrypt from 'bcrypt';
import * as jwt from 'jsonwebtoken';

@Injectable()
export class UsersService {
    private readonly _logger = new Logger(UsersService.name);
    constructor(private readonly prisma:PrismaService) {}

    async getAll(){
        return this.prisma.user.findMany()
    }

    async create(dto: CreateUserDto) {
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
                    userId: newUser.id, //TODO: что-то подумать над другим id ибо оно берётся общее
                    firstName: null,
                    lastName: null,
                    dateOfRegistration: new Date(),
                    email: null,
                    phoneNumber: null,
                },
            });
            return newUser;
        });

        this._logger.debug("Пользователь создан")

        return user;
    }


    async login(dto: LoginUserDto) {
        const existingUser = await this.prisma.user.findUnique({
            where: { login: dto.login },
        });

        if (!existingUser) {
            throw new BadRequestException('Incorrect login or password user!!!!');
        }

        const isPasswordValid = await bcrypt.compare(dto.password, existingUser.password);

        if (!isPasswordValid) {
            throw new BadRequestException('Incorrect login or password pass!!!!');
        }

        const token = jwt.sign({ userId: existingUser.id }, process.env.JWT_SECRET, { expiresIn: '1h' });

        return { token };
    }
}
