import { Injectable, CanActivate, ExecutionContext, ForbiddenException } from '@nestjs/common';
import { PrismaService } from '../prisma.service';

@Injectable()
export class IsClientGuard implements CanActivate {
    constructor(private readonly prisma: PrismaService) {}

    async canActivate(context: ExecutionContext): Promise<boolean> {
        const request = context.switchToHttp().getRequest();
        const userId = request.userId;

        if (!userId) {
            throw new ForbiddenException('User ID is missing from the request');
        }

        const client = await this.prisma.client.findUnique({
            where: { userId },
        });
        console.log('Client from database:', client);

        if (!client) {
            throw new ForbiddenException('Only clients can perform this action');
        }

        return true;
    }
}
