import { Injectable, CanActivate, ExecutionContext, ForbiddenException } from '@nestjs/common';
import { PrismaService } from '../prisma.service';

@Injectable()
export class IsClientGuard implements CanActivate {
    constructor(private readonly prisma: PrismaService) {}

    async canActivate(context: ExecutionContext): Promise<boolean> {
        const request = context.switchToHttp().getRequest();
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
