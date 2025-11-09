import { Injectable } from "@nestjs/common";
import { PrismaService } from "../prisma.service";

@Injectable()
export class RentalRepository {
  constructor(private readonly prisma: PrismaService) {}

  async getCompletedByUserAndCoworking(roleId: string, coworkingId: number) {
    return this.prisma.rentalRecord.findFirst({
      where: {
        userId: roleId,
        coworkingId: coworkingId,
        status: "completed",
      },
    });
  }
}
