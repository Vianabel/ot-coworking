import { Injectable, CanActivate, ExecutionContext, ForbiddenException } from '@nestjs/common';
import {PrismaService} from "../prisma.service";

@Injectable()
export class IsAdminGuard implements CanActivate {
    constructor(private readonly prisma: PrismaService) {}

    async canActivate(context: ExecutionContext): Promise<boolean> {
        const request = context.switchToHttp().getRequest();
        const userId = request.userId; // Убедись, что userId передаётся в запросе (например, из JWT)

        if (!userId) {
            throw new ForbiddenException('User ID is missing from the request');
        }

        const admin = await this.prisma.admin.findUnique({
            where: { userId },
        });

        if (!admin) {
            throw new ForbiddenException('Only administrators can perform this action');
        }

        return true;
    }
}
