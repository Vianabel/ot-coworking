import {BadRequestException, Injectable} from '@nestjs/common';
import {PrismaService} from "../prisma.service";
import {CreateUserDto} from "./users.dto";

@Injectable()
export class UsersService {
    constructor(private readonly prisma:PrismaService) {}

    async getAll(){
        return this.prisma.user.findMany()
    }

    async create(dto:CreateUserDto){
        const existingUser = await this.prisma.user.findUnique({
            where: {login: dto.login}
        });

        if(existingUser){
            throw new BadRequestException('User with this login already exist')
        }

        const {confirmPassword, ...userData} = dto

        return this.prisma.user.create({
            data:userData
        })
    }
}
