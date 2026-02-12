import {
  Controller,
  Get,
  Post,
  Delete,
  Body,
  Query,
  Res,
  Req,
  UnauthorizedException,
} from '@nestjs/common';
import { Response } from 'express';
import { GoogleCalendarService } from './google-calendar.service';
import { SetAutoAddDto } from '../dto/set-auto-add.dto';
import { TokenService } from '../auth/tokens/token.service';

@Controller('google-calendar')
export class GoogleCalendarController {
  constructor(
    private readonly googleCalendarService: GoogleCalendarService,
    private readonly tokenService: TokenService,
  ) {}

  @Get('auth')
  async auth(@Res() res: Response, @Req() req: any) {
    const refreshToken = req.cookies?.refreshToken;
    if (!refreshToken) {
      throw new UnauthorizedException('Необходима авторизация');
    }

    let payload: any;
    try {
      payload = await this.tokenService.validateRefreshToken(refreshToken);
    } catch {
      throw new UnauthorizedException('Недействительный refresh token');
    }

    const userId = payload.id;
    const authUrl = this.googleCalendarService.generateAuthUrl(userId);
    return res.redirect(authUrl);
  }

  @Get('callback')
  async callback(
    @Query('code') code: string,
    @Query('state') state: string,
    @Res() res: Response,
  ) {
    const userId = state;
    await this.googleCalendarService.handleCallback(code, userId);
    return res.send(`
      <script>
        window.opener.postMessage('google-calendar-connected', '*');
        window.close();
      </script>
    `);
  }

  @Get('status')
  async getStatus(@Req() req: any) {
    const userId: string = req.user.id;
    return this.googleCalendarService.getStatus(userId);
  }

  @Post('auto-add')
  async setAutoAdd(@Req() req: any, @Body() dto: SetAutoAddDto) {
    const userId: string = req.user.id;
    await this.googleCalendarService.setAutoAdd(userId, dto.enabled);
    return { success: true };
  }

  @Delete('disconnect')
  async disconnect(@Req() req: any) {
    const userId: string = req.user.id;
    await this.googleCalendarService.disconnect(userId);
    return { success: true };
  }
}
