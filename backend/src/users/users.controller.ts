import * as dotenv from 'dotenv';

dotenv.config();
import {
  Body,
  Controller,
  Get,
  Post,
  Req,
  Res,
  UnauthorizedException,
} from '@nestjs/common';
import express from 'express';
import { UsersService } from './users.service';
import { CreateUserDto, LoginUserDto, UserPayloadDto } from '../dto/users.dto';
import * as process from 'node:process';
import {
  ApiBearerAuth,
  ApiBody,
  ApiOperation,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';

@ApiTags('users')
@Controller('users')
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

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
  @Post('/registration')
  async registration(
    @Body() dto: CreateUserDto,
    @Req() req: express.Request,
    @Res() res: express.Response,
  ) {
    const userData: {
      user: UserPayloadDto;
      accessToken: string;
      refreshToken: string;
    } = await this.usersService.registration(dto, req);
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

  @ApiOperation({ summary: 'Авторизация' })
  @ApiBody({ type: LoginUserDto })
  @ApiResponse({
    status: 201,
    description: 'Пользователь успешно авторизован',
    type: UserPayloadDto,
  })
  @ApiResponse({ status: 400, description: 'Неверный пароль' })
  @Post('/login')
  async login(
    @Body() dto: LoginUserDto,
    @Res() res: express.Response,
    @Req() req: express.Request,
  ) {
    const userData: {
      user: UserPayloadDto;
      accessToken: string;
      refreshToken: string;
    } = await this.usersService.login(dto, req);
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

  @ApiOperation({ summary: 'Выход из аккаунта' })
  @ApiResponse({
    status: 201,
    description: 'Пользователь успешно вышел из аккаунта',
  })
  @Post('/logout')
  async logout(@Req() req: express.Request, @Res() res: express.Response) {
    const refreshToken: string = req.cookies?.refreshToken;
    await this.usersService.logout(refreshToken);
    res.clearCookie('refreshToken');
    return res.sendStatus(200);
  }

  @ApiOperation({ summary: 'Обновление токена' })
  @ApiResponse({ status: 200, description: 'Токены успешно обновлены' })
  @ApiResponse({
    status: 400,
    description: 'Невалидный или отсутствующий токен',
  })
  @ApiResponse({ status: 404, description: 'Пользователь не найден' })
  @ApiBearerAuth()
  @Get('/refresh')
  async getRefresh(@Req() req: express.Request, @Res() res: express.Response) {
    const refreshToken: string = req.cookies?.refreshToken;
    if (!refreshToken) {
      throw new UnauthorizedException('Refresh token отсутствует');
    }
    const userData: {
      user: UserPayloadDto;
      accessToken: string;
      refreshToken: string;
    } = await this.usersService.getRefresh(refreshToken);
    res.cookie('refreshToken', userData.refreshToken, {
      maxAge:
        Number(process.env.REFRESH_TOKEN_LIVE_TIME) * Number(process.env.DAY),
      httpOnly: true,
    });
    return res.json(userData);
  }

  @Get('/activate/:link')
  async activateEmail(
    @Req() req: express.Request,
    @Res() res: express.Response,
  ) {
    const activationLink: string = req.params.link;
    await this.usersService.activateEmail(activationLink);
    return res.redirect(`${process.env.CLIENT_URL}`);
  }

  @ApiBearerAuth()
  @Get('/admin')
  async testAdmin(@Req() req: express.Request, @Res() res: express.Response) {
    res.send('testAdmin');
  }

  @ApiBearerAuth()
  @Get('/user')
  async testUser(@Req() req: express.Request, @Res() res: express.Response) {
    res.send('testUser');
  }

  @ApiBearerAuth()
  @Get('/support')
  async testSupport(@Req() req: express.Request, @Res() res: express.Response) {
    res.send('testSupport');
  }
}
