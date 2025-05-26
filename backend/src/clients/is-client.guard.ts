import { Injectable, CanActivate, ExecutionContext, ForbiddenException } from '@nestjs/common';
import { PrismaService } from '../prisma.service';
import * as jwt from 'jsonwebtoken';

@Injectable()
export class IsClientGuard implements CanActivate {
    constructor(private readonly prisma: PrismaService) {}

    async canActivate(context: ExecutionContext): Promise<boolean> {
        const request = context.switchToHttp().getRequest();

        console.log(request.path)
        if (request.path.startsWith('/payments/webhook')) {
            return true;
        }

        if (!request.user) {
            const authHeader = request.headers.authorization;
            if (!authHeader) {
                throw new ForbiddenException('Authorization header is missing');
            }

            const token = authHeader.split(' ')[1];
            if (!token) {
                throw new ForbiddenException('Token is missing');
            }

            try {
                const payload: any = jwt.verify(token, process.env.JWT_SECRET);
                request.user = payload;
            } catch (error) {
                throw new ForbiddenException('Invalid token');
            }
        }

        const user = request.user;

        if (!user || user.role !== 'client') {
            throw new ForbiddenException('Only clients can perform this action');
        }

        const client = await this.prisma.client.findUnique({
            where: { id: user.roleId },
        });
        if (!client) {
            throw new ForbiddenException('Client not found');
        }

        return true;
    }
}
