import * as dotenv from 'dotenv';

dotenv.config();
import { Injectable, InternalServerErrorException } from '@nestjs/common';
import * as jwt from 'jsonwebtoken';
import { PrismaService } from '../../prisma.service';
import * as process from 'node:process';
import { JwtPayload } from 'jsonwebtoken';
import { AuthToken } from '@prisma/client';
import express from 'express';
import { IResult, UAParser } from 'ua-parser-js';

@Injectable()
export class TokenService {
  constructor(private prisma: PrismaService) {}

  async generateTokens(payload: any) {
    const accessSecret: string | undefined = process.env.JWT_ACCESS_SECRET_KEY;
    const refreshSecret: string | undefined =
      process.env.JWT_REFRESH_SECRET_KEY;

    if (!accessSecret || !refreshSecret) {
      throw new InternalServerErrorException(
        'JWT ключи не найдены в .env файле',
      );
    }

    const accessToken: string = jwt.sign(payload, accessSecret, {
      expiresIn: '1d',
    });
    const refreshToken: string = jwt.sign(payload, refreshSecret, {
      expiresIn: '30d',
    });
    return { accessToken, refreshToken };
  }

  async validateAccessToken(token: string) {
    const accessSecret: string | undefined = process.env.JWT_ACCESS_SECRET_KEY;
    if (!accessSecret) {
      throw new InternalServerErrorException(
        'JWT_ACCESS не найден в .env файле',
      );
    }
    const userData: string | JwtPayload = jwt.verify(token, accessSecret);
    return userData;
  }

  async validateRefreshToken(token: string) {
    const refreshSecret: string | undefined =
      process.env.JWT_REFRESH_SECRET_KEY;
    if (!refreshSecret) {
      throw new InternalServerErrorException(
        'JWT_ACCESS не найден в .env файле',
      );
    }
    const userData: string | JwtPayload = jwt.verify(token, refreshSecret);
    return userData;
  }

  async saveToken(userId: string, refreshToken: string, req?: express.Request) {
    const rawUserAgent = req?.headers['user-agent'] || 'unknown';
    const ipAddress =
      (req?.headers['x-forwarded-for'] as string)?.split(',')[0]?.trim() ||
      req?.socket?.remoteAddress ||
      'unknown';

    const tokenData: AuthToken | null = await this.prisma.authToken.findFirst({
      where: { userId: userId, ipAddress: ipAddress },
    });

    const parser = new UAParser(rawUserAgent);
    const result: IResult = parser.getResult();

    const deviceType:
      | 'mobile'
      | 'tablet'
      | 'console'
      | 'smarttv'
      | 'wearable'
      | 'xr'
      | 'embedded'
      | 'desktop' = result.device.type || 'desktop';
    const osName: string = result.os.name || 'unknown';
    const osVersion: string = result.os.version || '';
    const deviceInfo = `${deviceType} (${osName} ${osVersion})`;

    const browserName: string = result.browser.name || 'unknown';
    const browserVersion: string = result.browser.version || '';
    const userAgent = `${browserName} ${browserVersion}`;

    if (tokenData) {
      await this.prisma.authToken.update({
        where: { id: tokenData.id },
        data: { refreshToken },
      });
      return (tokenData.refreshToken = refreshToken);
    }
    const token: AuthToken = await this.prisma.authToken.create({
      data: {
        userId,
        refreshToken,
        deviceInfo,
        userAgent,
        ipAddress,
      },
    });

    return token;
  }

  async removeToken(refreshToken: string) {
    const tokenData: AuthToken = await this.prisma.authToken.delete({
      where: { refreshToken: refreshToken },
    });
    return tokenData;
  }

  async findToken(refreshToken: string) {
    const tokenData: AuthToken | null = await this.prisma.authToken.findFirst({
      where: { refreshToken: refreshToken },
    });
    return tokenData;
  }
}
