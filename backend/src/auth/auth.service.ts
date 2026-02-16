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
import { TokenService } from './tokens/token.service';
import { UserRepository } from '../repositories/user.repository';
import { JwtPayload } from 'jsonwebtoken';
import { AuthToken, User } from '@prisma/client';
import express from 'express';
import { PinoLogger } from 'nestjs-pino';
import { LogExecution } from '../decorators/log.decorator';
import { MetricsService } from '../metrics/metrics.service';
import * as crypto from 'crypto';
import { PasswordResetTokenRepository } from './password-reset-token.repository';

dotenv.config();

@Injectable()
export class AuthService {
  constructor(
    private emailService: EmailService,
    private tokenService: TokenService,
    private userRepository: UserRepository,
    private readonly logger: PinoLogger,
    private readonly metricsService: MetricsService,
    private readonly passwordResetTokenRepository: PasswordResetTokenRepository,
  ) {
    logger.setContext(AuthService.name);
  }

  @LogExecution()
  async registration(
    dto: CreateUserDto,
    request: express.Request,
    userRole: string = 'anonymous',
  ) {
    return this.metricsService.trackOperation<any>(
      'auth',
      'registration',
      userRole,
      async () => {
        this.logger.info('Регистрация нового пользователя', {
          userRole,
          email: dto.email,
        });
        const existingUser: User | null =
          await this.userRepository.getUserByEmail(dto.email);
        if (existingUser) {
          this.logger.warn(`Пользователь с email ${dto.email} уже существует`, {
            userRole,
          });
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

        this.logger.debug(`Пользователь создан с ID: ${user.id}`, {
          userRole,
        });

        await this.emailService
          .sendActivationLink(
            dto.email,
            `${process.env.API_URL}/auth/activate/${activationLink}`,
          )
          .catch((error) => {
            this.logger.error('Ошибка отправки email активации', {
              userRole,
              error: error.message,
              email: dto.email,
            });
          });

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

        this.logger.info('Регистрация успешно завершена', {
          userRole,
          userId: user.id,
          email: user.email,
        });

        return { ...tokens, user: userPayload };
      },
    );
  }

  @LogExecution()
  async activateEmail(activationLink: string, userRole: string = 'anonymous') {
    return this.metricsService.trackOperation<any>(
      'auth',
      'activate_email',
      userRole,
      async () => {
        this.logger.info('Активация email по ссылке', {
          userRole,
          activationLink,
        });
        const user: User | null =
          await this.userRepository.getUserByActivationLink(activationLink);
        if (!user) {
          this.logger.warn('Некорректная ссылка активации', {
            userRole,
            activationLink,
          });
          throw new BadRequestException('Некорректная ссылка активации');
        }
        await this.userRepository.updateActivationLink(activationLink);
        this.logger.info('Email успешно активирован', {
          userRole,
          userId: user.id,
          email: user.email,
        });
      },
    );
  }

  @LogExecution()
  async login(
    dto: LoginUserDto,
    request: express.Request,
    userRole: string = 'anonymous',
  ) {
    return this.metricsService.trackOperation<any>(
      'auth',
      'login',
      userRole,
      async () => {
        this.logger.info('Попытка входа пользователя', {
          userRole,
          email: dto.email,
        });
        const existingUser: User | null =
          await this.userRepository.getUserByEmail(dto.email);
        if (!existingUser) {
          this.logger.warn(`Пользователь с email ${dto.email} не найден`, {
            userRole,
          });
          throw new NotFoundException(
            `Пользователь с таким email ${dto.email} не найден`,
          );
        }

        const isPassEquals: boolean = await bcrypt.compare(
          dto.password,
          existingUser.password,
        );
        if (!isPassEquals) {
          this.logger.warn('Неверный пароль для пользователя', {
            userRole,
            email: dto.email,
          });
          throw new UnauthorizedException('Неверный email или пароль');
        }

        const userDto = new UserPayloadDto(existingUser);
        const tokens: {
          accessToken: string;
          refreshToken: string;
        } = await this.tokenService.generateTokens({ ...userDto });

        await this.tokenService.saveToken(
          userDto.id,
          tokens.refreshToken,
          request,
        );
        this.logger.info('Вход пользователя успешен', {
          userRole,
          userId: existingUser.id,
          email: existingUser.email,
        });
        return { ...tokens, user: userDto };
      },
    );
  }

  @LogExecution()
  async logout(refreshToken: string, userRole: string = 'anonymous') {
    return this.metricsService.trackOperation<any>(
      'auth',
      'logout',
      userRole,
      async () => {
        this.logger.info('Выход пользователя из системы', { userRole });
        const result = await this.tokenService.removeToken(refreshToken);
        this.logger.debug('Токен удален из базы данных', { userRole });
        return result;
      },
    );
  }

  @LogExecution()
  async getRefresh(refreshToken: string, userRole: string = 'anonymous') {
    return this.metricsService.trackOperation<any>(
      'auth',
      'refresh',
      userRole,
      async () => {
        this.logger.info('Обновление токенов', { userRole });
        if (!refreshToken) {
          this.logger.warn('Попытка обновить токен без refreshToken', {
            userRole,
          });
          throw new UnauthorizedException('Невалидный токен');
        }

        const userData: string | JwtPayload =
          await this.tokenService.validateRefreshToken(refreshToken);

        const tokenFromDb: AuthToken | null =
          await this.tokenService.findToken(refreshToken);

        if (!userData || !tokenFromDb) {
          this.logger.warn('Токен не найден в базе данных или невалиден', {
            userRole,
          });
          throw new NotFoundException('Токен не найден');
        }

        const user: User | null = await this.userRepository.getUserById(
          userData['id'],
        );

        if (!user) {
          this.logger.warn(
            `Пользователь с ID ${(userData as any).id} не найден`,
            {
              userRole,
            },
          );
          throw new NotFoundException('Пользователь не найден');
        }

        const userDto = new UserPayloadDto(user);
        const tokens = await this.tokenService.generateTokens({ ...userDto });

        await this.tokenService.saveToken(userDto.id, tokens.refreshToken);

        this.logger.info('Токены успешно обновлены', {
          userRole,
          userId: user.id,
        });
        return { ...tokens, user: userDto };
      },
    );
  }

  @LogExecution()
  async submitPassword(
    hashPassword: string,
    userId: string,
    userRole: string = 'anonymous',
  ) {
    return this.metricsService.trackOperation<any>(
      'auth',
      'submit_password',
      userRole,
      async () => {
        this.logger.info('Подтверждение пароля пользователя', {
          userRole,
          userId,
        });
        const result = await this.userRepository.submitPassword(
          hashPassword,
          userId,
        );
        this.logger.debug('Пароль подтвержден', { userRole });
        return result;
      },
    );
  }

  @LogExecution()
  async findOrCreateGoogleUser(
    googleUser: any,
    userRole: string = 'google',
  ): Promise<User> {
    return this.metricsService.trackOperation<User>(
      'auth',
      'find_or_create_google_user',
      userRole,
      async () => {
        this.logger.info('Поиск или создание пользователя Google', {
          userRole,
          email: googleUser.email,
          googleId: googleUser.googleId,
        });
        const { email, googleId } = googleUser;

        let user: User | null =
          await this.userRepository.getUserByGoogleId(googleId);
        if (user) {
          this.logger.debug('Пользователь найден по Google ID', {
            userRole,
            userId: user.id,
          });
          return user;
        }

        user = await this.userRepository.getUserByEmail(email);
        if (user) {
          this.logger.debug(
            'Пользователь найден по email, обновление Google ID',
            {
              userRole,
              userId: user.id,
            },
          );
          return this.userRepository.updateUser(user.id, { googleId });
        }

        this.logger.debug('Создание нового пользователя Google', { userRole });
        const randomPassword: string = await bcrypt.hash(
          Math.random().toString(36),
          3,
        );

        const newUser = await this.userRepository.createUser(
          email,
          randomPassword,
          '',
          true,
          googleId,
        );
        this.logger.info('Новый пользователь Google создан', {
          userRole,
          userId: newUser.id,
          email: newUser.email,
        });
        return newUser;
      },
    );
  }

  async forgotPassword(email: string, userRole: string = 'anonymous') {
    return this.metricsService.trackOperation<any>(
      'auth',
      'forgot_password',
      userRole,
      async () => {
        const user = await this.userRepository.getUserByEmail(email);
        if (!user) {
          this.logger.warn(
            `Попытка сброса пароля для несуществующего email: ${email}`,
            { userRole },
          );
          return {
            message:
              'Если пользователь с таким email существует, ему отправлено письмо',
          };
        }

        const token = crypto.randomBytes(32).toString('hex');
        const expiresAt = new Date();
        expiresAt.setHours(expiresAt.getHours() + 1);

        await this.passwordResetTokenRepository.create({
          userId: user.id,
          token,
          expiresAt,
        });

        const resetLink = `${process.env.CLIENT_URL}/reset-password?token=${token}`;
        await this.emailService.sendPasswordResetEmail(user.email, resetLink);

        return {
          message:
            'Если пользователь с таким email существует, ему отправлено письмо',
        };
      },
    );
  }

  async resetPassword(
    token: string,
    newPassword: string,
    userRole: string = 'anonymous',
  ) {
    return this.metricsService.trackOperation<any>(
      'auth',
      'reset_password',
      userRole,
      async () => {
        const resetToken =
          await this.passwordResetTokenRepository.findValidToken(token);
        if (!resetToken) {
          throw new BadRequestException('Недействительный или истекший токен');
        }

        const hashedPassword = await bcrypt.hash(newPassword, 3);
        await this.userRepository.updatePassword(
          resetToken.userId,
          hashedPassword,
        );

        await this.passwordResetTokenRepository.deleteByUserId(
          resetToken.userId,
        );

        return { message: 'Пароль успешно изменён' };
      },
    );
  }
}
