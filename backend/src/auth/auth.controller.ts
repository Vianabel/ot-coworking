import {
  Body,
  Controller,
  Get,
  NotFoundException,
  Post,
  Req,
  Res,
  UnauthorizedException,
  UseGuards,
} from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import express from 'express';
import { AuthService } from './auth.service';
import { TokenService } from './tokens/token.service';
import { CreateUserDto, LoginUserDto, UserPayloadDto } from '../dto/users.dto';
import { User } from '@prisma/client';
import { ApiBody, ApiOperation, ApiResponse } from '@nestjs/swagger';
import { PinoLogger } from 'nestjs-pino';
import { LogExecution } from '../decorators/log.decorator';

@Controller('auth')
export class AuthController {
  constructor(
    private authService: AuthService,
    private tokenService: TokenService,
    private readonly logger: PinoLogger,
  ) {
    logger.setContext(AuthController.name);
  }

  @Get('google')
  @UseGuards(AuthGuard('google'))
  googleLogin() {}

  @Get('google/callback')
  @UseGuards(AuthGuard('google'))
  async googleLoginCallback(@Req() req: any, @Res() res: express.Response) {
    try {
      const googleUser = req.user;
      const user: User =
        await this.authService.findOrCreateGoogleUser(googleUser);
      const userPayload = new UserPayloadDto(user);

      const tokens = await this.tokenService.generateTokens({ ...userPayload });
      await this.tokenService.saveToken(
        userPayload.id,
        tokens.refreshToken,
        req,
      );

      res.cookie('refreshToken', tokens.refreshToken, {
        maxAge:
          Number(process.env.REFRESH_TOKEN_LIVE_TIME) * Number(process.env.DAY),
        httpOnly: true,
      });

      const clientUrl = process.env.CLIENT_URL || 'http://localhost:5173';
      res.redirect(
        `${clientUrl}/login/success?accessToken=${tokens.accessToken}`,
      );
    } catch (error) {
      const clientUrl = process.env.CLIENT_URL || 'http://localhost:5173';
      res.redirect(`${clientUrl}/login?error=google_auth_failed`);
    }
  }

  @Post('/registration')
  @LogExecution()
  @ApiOperation({ summary: 'Регистрация' })
  @ApiBody({ type: CreateUserDto })
  @ApiResponse({
    status: 201,
    description: 'Пользователь успешно зарегистрирован',
    type: UserPayloadDto,
  })
  @ApiResponse({
    status: 400,
    description: 'Пользователь с таким email уже существует',
  })
  async registration(
    @Body() dto: CreateUserDto,
    @Req() req: express.Request,
    @Res() res: express.Response,
  ) {
    this.logger.info(
      'POST /auth/registration - Регистрация нового пользователя',
      {
        email: dto.email,
      },
    );

    const userData: {
      user: UserPayloadDto;
      accessToken: string;
      refreshToken: string;
    } = await this.authService.registration(dto, req);
    res.cookie('refreshToken', userData.refreshToken, {
      maxAge:
        Number(process.env.REFRESH_TOKEN_LIVE_TIME) * Number(process.env.DAY),
      httpOnly: true,
    });
    this.logger.info('Регистрация завершена успешно', {
      userId: userData.user.id,
      email: userData.user.email,
    });

    return res.json({
      refreshToken: userData.refreshToken,
      accessToken: userData.accessToken,
      user: userData.user,
    });
  }

  @Post('/login')
  @LogExecution()
  @ApiOperation({ summary: 'Авторизация' })
  @ApiBody({ type: LoginUserDto })
  @ApiResponse({
    status: 201,
    description: 'Пользователь успешно авторизован',
    type: UserPayloadDto,
  })
  @ApiResponse({ status: 400, description: 'Неверный пароль' })
  async login(
    @Body() dto: LoginUserDto,
    @Res() res: express.Response,
    @Req() req: express.Request,
  ) {
    this.logger.info('POST /auth/login - Вход пользователя', {
      email: dto.email,
    });
    const userData: {
      user: UserPayloadDto;
      accessToken: string;
      refreshToken: string;
    } = await this.authService.login(dto, req);
    res.cookie('refreshToken', userData.refreshToken, {
      maxAge:
        Number(process.env.REFRESH_TOKEN_LIVE_TIME) * Number(process.env.DAY),
      httpOnly: true,
    });
    this.logger.info('Вход пользователя выполнен успешно', {
      userId: userData.user.id,
      email: userData.user.email,
    });
    return res.json({
      refreshToken: userData.refreshToken,
      accessToken: userData.accessToken,
      user: userData.user,
    });
  }

  @Post('/logout')
  @LogExecution()
  @ApiOperation({ summary: 'Выход из аккаунта' })
  @ApiResponse({
    status: 201,
    description: 'Пользователь успешно вышел из аккаунта',
  })
  async logout(@Req() req: express.Request, @Res() res: express.Response) {
    this.logger.info('POST /auth/logout - Выход пользователя из системы');
    const refreshToken: string = req.cookies?.refreshToken;
    await this.authService.logout(refreshToken);
    res.clearCookie('refreshToken');
    this.logger.debug('Куки refreshToken очищены');
    return res.sendStatus(200);
  }

  @Get('/refresh')
  @LogExecution()
  @ApiOperation({ summary: 'Обновление токена' })
  async getRefresh(@Req() req: express.Request, @Res() res: express.Response) {
    this.logger.info('GET /auth/refresh - Обновление токенов');
    const refreshToken: string = req.cookies?.refreshToken;
    if (!refreshToken) {
      this.logger.warn('Refresh token отсутствует в куках');
      throw new UnauthorizedException('Refresh token отсутствует');
    }
    const userData = await this.authService.getRefresh(refreshToken);
    res.cookie('refreshToken', userData.refreshToken, {
      maxAge:
        Number(process.env.REFRESH_TOKEN_LIVE_TIME) * Number(process.env.DAY),
      httpOnly: true,
      sameSite: 'lax',
    });

    this.logger.info('Токены успешно обновлены', {
      userId: userData.user.id,
    });

    return res.json({
      accessToken: userData.accessToken,
      user: userData.user,
    });
  }

  @Get('/activate/:link')
  @LogExecution()
  async activateEmail(
    @Req() req: express.Request,
    @Res() res: express.Response,
  ) {
    const activationLink: string = req.params.link;
    this.logger.info(`GET /auth/activate/:link - Активация email по ссылке`, {
      activationLink,
    });
    await this.authService.activateEmail(activationLink);
    this.logger.debug('Перенаправление на клиентский URL');
    return res.redirect(`${process.env.CLIENT_URL}`);
  }

  @Post('/submit-password')
  @LogExecution()
  async submitPassword(@Req() req: any, @Body() body: { password: string }) {
    this.logger.info('POST /auth/submit-password - Подтверждение пароля');
    const password = body.password;
    const userId = req.user.id;

    this.logger.debug('Данные запроса', {
      userId,
      hasPassword: !!password,
    });

    if (!password) {
      this.logger.warn('Пароль отсутствует в теле запроса');
      throw new NotFoundException('Пароль отсутствует');
    }

    const isValid = await this.authService.submitPassword(password, userId);
    this.logger.info('Пароль подтвержден', {
      userId,
      isValid,
    });
    return { isValid };
  }
}
