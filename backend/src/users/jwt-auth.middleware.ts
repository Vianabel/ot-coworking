import { Injectable, NestMiddleware, UnauthorizedException } from '@nestjs/common';
import * as jwt from 'jsonwebtoken';

@Injectable()
export class AuthMiddleware implements NestMiddleware {
    use(req: any, res: any, next: () => void) {
        console.log(req.path)
        if (req.path.startsWith('/payments/webhook')) {
            return next();
        }

        const authHeader = req.headers['authorization'];
        if (!authHeader) {
            console.log('No token provided')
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
            console.log('Invalid or expired token')
            throw new UnauthorizedException('Invalid or expired token');
        }
    }
}
