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

@Controller('auth')
export class AuthController {
  constructor(
    private authService: AuthService,
    private tokenService: TokenService,
  ) {}

  @Get('google')
  @UseGuards(AuthGuard('google'))
  googleLogin() {}

  // auth.controller.ts - в методе googleLoginCallback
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

      // Убедитесь, что CLIENT_URL правильный
      const clientUrl = process.env.CLIENT_URL || 'http://localhost:5173';
      res.redirect(
        `${clientUrl}/login/success?accessToken=${tokens.accessToken}`,
      );
    } catch (error) {
      console.error('Google auth error:', error);
      const clientUrl = process.env.CLIENT_URL || 'http://localhost:5173';
      res.redirect(`${clientUrl}/login?error=google_auth_failed`);
    }
  }

  @Post('/registration')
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
    return res.json({
      refreshToken: userData.refreshToken,
      accessToken: userData.accessToken,
      user: userData.user,
    });
  }

  @Post('/login')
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
    return res.json({
      refreshToken: userData.refreshToken,
      accessToken: userData.accessToken,
      user: userData.user,
    });
  }

  @Post('/logout')
  @ApiOperation({ summary: 'Выход из аккаунта' })
  @ApiResponse({
    status: 201,
    description: 'Пользователь успешно вышел из аккаунта',
  })
  async logout(@Req() req: express.Request, @Res() res: express.Response) {
    const refreshToken: string = req.cookies?.refreshToken;
    await this.authService.logout(refreshToken);
    res.clearCookie('refreshToken');
    return res.sendStatus(200);
  }

  @Get('/refresh')
  @ApiOperation({ summary: 'Обновление токена' })
  async getRefresh(@Req() req: express.Request, @Res() res: express.Response) {
    const refreshToken: string = req.cookies?.refreshToken;
    if (!refreshToken) {
      throw new UnauthorizedException('Refresh token отсутствует');
    }
    const userData = await this.authService.getRefresh(refreshToken);
    res.cookie('refreshToken', userData.refreshToken, {
      maxAge:
        Number(process.env.REFRESH_TOKEN_LIVE_TIME) * Number(process.env.DAY),
      httpOnly: true,
      sameSite: 'lax',
    });

    return res.json({
      accessToken: userData.accessToken,
      user: userData.user,
    });
  }

  @Get('/activate/:link')
  async activateEmail(
    @Req() req: express.Request,
    @Res() res: express.Response,
  ) {
    const activationLink: string = req.params.link;
    await this.authService.activateEmail(activationLink);
    return res.redirect(`${process.env.CLIENT_URL}`);
  }

  @Post('/submit-password')
  async submitPassword(@Req() req: any, @Body() body: { password: string }) {
    const password = body.password;
    const userId = req.user.id;

    if (!password) {
      throw new NotFoundException('Пароль отсутствует');
    }

    const isValid = await this.authService.submitPassword(password, userId);
    return { isValid };
  }
}
