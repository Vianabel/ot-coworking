import { Injectable, CanActivate, ExecutionContext, ForbiddenException } from '@nestjs/common';
import { PrismaService } from '../prisma.service';

@Injectable()
export class IsAdminGuard implements CanActivate {
    constructor(private readonly prisma: PrismaService) {}

    async canActivate(context: ExecutionContext): Promise<boolean> {
        const request = context.switchToHttp().getRequest();
        const user = request.user;

        if (!user || user.role !== 'admin') {
            throw new ForbiddenException('Only administrators can perform this action');
        }

        const admin = await this.prisma.admin.findUnique({
            where: { id: user.roleId },
        });

        if (!admin) {
            throw new ForbiddenException('Admin not found');
        }

        return true;
    }
}
