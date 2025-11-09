import * as dotenv from "dotenv";
import { HttpException, HttpStatus, InternalServerErrorException } from "@nestjs/common";
import { Request, Response } from "express";
import * as jwt from "jsonwebtoken";
import process from "node:process";
import { Role } from "@prisma/client";

dotenv.config();

export function authMiddleware(requiredRoles: Role[]) {
  return (req: Request, res: Response, next: () => void) => {
    if (req.path.startsWith("/payments/webhook")) {
      return next();
    }

    const authHeader: string | undefined = req.headers["authorization"];
    if (!authHeader) {
      throw new HttpException("Токен не предоставлен", HttpStatus.UNAUTHORIZED);
    }

    const accessSecret: string | undefined = process.env.JWT_ACCESS_SECRET_KEY;
    if (!accessSecret) {
      throw new InternalServerErrorException("JWT_ACCESS не найден в .env файле");
    }

    const token: string = authHeader.split(" ")[1];
    let payload: any;
    try {
      payload = jwt.verify(token, accessSecret);
    } catch (err) {
      throw new HttpException("Токен не предоставлен", HttpStatus.UNAUTHORIZED);
    }

    if (!requiredRoles.includes(payload.role)) {
      throw new HttpException("Недостаточно прав", HttpStatus.FORBIDDEN);
    }
    (req as any).user = payload.user;
    next();
  };
}
