import { Controller, Get, Req, Res, UseGuards } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import express from 'express';
import { UsersService } from '../services/users.service';
import { TokenService } from '../services/token.service';
import { UserPayloadDto } from '../dto/users.dto';
import { User } from '@prisma/client';

@Controller('auth')
export class AuthController {
  constructor(
    private usersService: UsersService,
    private tokenService: TokenService,
  ) {}

  @Get('google')
  @UseGuards(AuthGuard('google'))
  googleLogin() {}

  @Get('google/callback')
  @UseGuards(AuthGuard('google'))
  async googleLoginCallback(@Req() req: any, @Res() res: express.Response) {
    const googleUser = req.user;

    const user: User =
      await this.usersService.findOrCreateGoogleUser(googleUser);

    const userPayload = new UserPayloadDto(user);
    const tokens: {
      accessToken: string;
      refreshToken: string;
    } = await this.tokenService.generateTokens({ ...userPayload });

    await this.tokenService.saveToken(userPayload.id, tokens.refreshToken, req);

    res.cookie('refreshToken', tokens.refreshToken, {
      maxAge:
        Number(process.env.REFRESH_TOKEN_LIVE_TIME) * Number(process.env.DAY),
      httpOnly: true,
    });

    res.redirect(
      `${process.env.CLIENT_URL}/login/success?accessToken=${tokens.accessToken}`,
    );
  }
}
