import * as dotenv from 'dotenv';
import {
  HttpException,
  HttpStatus,
  InternalServerErrorException,
} from '@nestjs/common';
import { Request, Response } from 'express';
import * as jwt from 'jsonwebtoken';
import { Role } from '@prisma/client';

dotenv.config();

type JwtAny = Record<string, any>;

export function optionalAuthMiddleware() {
  return (req: Request, res: Response, next: () => void) => {
    const authHeader = req.headers.authorization;

    if (authHeader && authHeader.startsWith('Bearer ')) {
      const token = authHeader.substring(7);
      const accessSecret = process.env.JWT_ACCESS_SECRET_KEY;
      
      if (accessSecret) {
        try {
          const user = jwt.verify(token, accessSecret) as JwtAny;
          const userData = typeof user.user === 'object' && user.user !== null
            ? user.user
            : user;
          req.user = userData;
        } catch (err) {
          console.error('Invalid token:', err.message);
        }
      }
    }
    
    return next();
  };
}

export function authMiddleware(requiredRoles: Role[]) {
  return (req: Request, res: Response, next: () => void) => {
    try {
      if (req.path.startsWith('/auth/refresh')) {
        return next();
      }

      if (req.path.startsWith('/payments/webhook')) {
        return next();
      }

      if (req.path.startsWith('/google-calendar/auth')) {
        return next();
      }

      const authHeader = req.headers['authorization'] || '';
      if (!authHeader) {
        throw new HttpException(
          'Токен не предоставлен',
          HttpStatus.UNAUTHORIZED,
        );
      }

      const accessSecret = process.env.JWT_ACCESS_SECRET_KEY;
      if (!accessSecret) {
        throw new InternalServerErrorException(
          'JWT_ACCESS не найден в .env файле',
        );
      }

      const parts = authHeader.split(' ');
      if (parts.length !== 2 || parts[0] !== 'Bearer') {
        throw new HttpException(
          'Неверный формат токена',
          HttpStatus.UNAUTHORIZED,
        );
      }

      const token = parts[1];
      let payload: JwtAny;
      try {
        payload = jwt.verify(token, accessSecret) as JwtAny;
      } catch (err) {
        throw new HttpException(
          'Невалидный или просроченный токен',
          HttpStatus.UNAUTHORIZED,
        );
      }

      const user =
        typeof payload.user === 'object' && payload.user !== null
          ? payload.user
          : payload;

      const userRole = user.role !== undefined ? String(user.role) : undefined;

      const requiredRoleNames = requiredRoles.map((r) => String(r));
      const roleMatches = requiredRoles.some((r) => {
        const roleName = Role[r as unknown as number] || String(r);
        return roleName === userRole || String(r) === String(userRole);
      });

      if (!user || !user.role || !roleMatches) {
        throw new HttpException('Недостаточно прав', HttpStatus.FORBIDDEN);
      }

      (req as any).user = user;

      return next();
    } catch (err) {
      console.error('authMiddleware error', err);
      if (err instanceof HttpException) throw err;
      throw new HttpException('Ошибка авторизации', HttpStatus.UNAUTHORIZED);
    }
  };
}
