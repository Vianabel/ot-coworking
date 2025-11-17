import * as dotenv from 'dotenv';
import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { CreateUserDto, LoginUserDto, UserPayloadDto } from '../dto/users.dto';
import * as bcrypt from 'bcrypt';
import * as uuid from 'uuid';
import { EmailService } from '../email/email.service';
import { TokenService } from '../token/token.service';
import { HttpException, HttpStatus } from '@nestjs/common';
import { UserRepository } from '../repositories/user.repository';
import { JwtPayload } from 'jsonwebtoken';
import { AuthToken, User } from '@prisma/client';
import express from 'express';

dotenv.config();

@Injectable()
export class UsersService {
  constructor(
    private emailService: EmailService,
    private tokenService: TokenService,
    private userRepository: UserRepository,
  ) {}

  async registration(dto: CreateUserDto, request: express.Request) {
    const existingUser: User | null = await this.userRepository.findUserByEmail(
      dto.email,
    );
    if (existingUser) {
      throw new ConflictException(
        `Пользователь с таким email ${dto.email} уже существует`,
      );
    }
    const hashPassword: string = await bcrypt.hash(dto.password, 3);
    const activationLink: string = uuid.v4();
    const user: User = await this.userRepository.createUser(
      dto.email,
      hashPassword,
      activationLink,
    );

    await this.emailService
      .sendActivationLink(
        dto.email,
        `${process.env.API_URL}/users/activate/${activationLink}`,
      )
      .catch(console.error);

    const userPayload = new UserPayloadDto(user);
    const tokens: {
      accessToken: string;
      refreshToken: string;
    } = await this.tokenService.generateTokens({ ...userPayload });
    await this.tokenService.saveToken(
      userPayload.id,
      tokens.refreshToken,
      request,
    );

    return { ...tokens, user: userPayload };
  }

  async activateEmail(activationLink: string) {
    const user: User | null =
      await this.userRepository.findUserByActivationLink(activationLink);
    if (!user) {
      throw new BadRequestException('Некорректная ссылка активации');
    }
    await this.userRepository.updateActivationLink(activationLink);
  }

  async login(dto: LoginUserDto, request: express.Request) {
    const existingUser: User | null = await this.userRepository.findUserByEmail(
      dto.email,
    );
    if (!existingUser) {
      throw new NotFoundException(
        `Пользователь с таким email ${dto.email} не найден`,
      );
    }

    const isPassEquals: boolean = await bcrypt.compare(
      dto.password,
      existingUser.password,
    );
    if (!isPassEquals) {
      throw new UnauthorizedException('Неверный email или пароль');
    }

    const userDto = new UserPayloadDto(existingUser);
    const tokens: {
      accessToken: string;
      refreshToken: string;
    } = await this.tokenService.generateTokens({ ...userDto });

    await this.tokenService.saveToken(userDto.id, tokens.refreshToken, request);
    return { ...tokens, user: userDto };
  }

  async logout(refreshToken: string) {
    return await this.tokenService.removeToken(refreshToken);
  }

  async getRefresh(refreshToken: string) {
    if (!refreshToken) {
      throw new UnauthorizedException('Невалидный токен');
    }
    const userData: string | JwtPayload =
      await this.tokenService.validateRefreshToken(refreshToken);
    const tokenFromDb: AuthToken | null =
      await this.tokenService.findToken(refreshToken);
    if (!userData || !tokenFromDb) {
      throw new HttpException('Токен не найден', HttpStatus.BAD_REQUEST);
    }

    const user: User | null = await this.userRepository.findUserById(
      userData['id'],
    );
    if (!user) {
      throw new NotFoundException('Пользователь не найден');
    }
    const userDto = new UserPayloadDto(user);
    const tokens: {
      accessToken: string;
      refreshToken: string;
    } = await this.tokenService.generateTokens({ ...userDto });

    await this.tokenService.saveToken(userDto.id, tokens.refreshToken);
    return { ...tokens, user: userDto };
  }

  async submitPassword(hashPassword: string, userId: string) {
    return this.userRepository.submitPassword(hashPassword, userId);
  }

  async findOrCreateGoogleUser(googleUser: any): Promise<User> {
    const { email, googleId } = googleUser;

    let user: User | null =
      await this.userRepository.findUserByGoogleId(googleId);
    if (user) return user;

    user = await this.userRepository.findUserByEmail(email);
    if (user) {
      return this.userRepository.updateUser(user.id, { googleId });
    }

    const randomPassword: string = await bcrypt.hash(
      Math.random().toString(36),
      3,
    );
    return this.userRepository.createUser(
      email,
      randomPassword,
      '',
      true,
      googleId,
    );
  }
}
