import { Injectable, NestMiddleware, UnauthorizedException } from '@nestjs/common';
import * as jwt from 'jsonwebtoken';

@Injectable()
export class AuthMiddleware implements NestMiddleware {
    use(req: any, res: any, next: () => void) {
        const authHeader = req.headers['authorization'];
        if (!authHeader) {
            throw new UnauthorizedException('No token provided');
        }

        const token = authHeader.split(' ')[1];
        try {
            const payload: any = jwt.verify(token, process.env.JWT_SECRET);

            req.user = {
                roleId: payload.roleId,
                role: payload.role,
            };

            next();
        } catch (err) {
            throw new UnauthorizedException('Invalid or expired token');
        }
    }
}
