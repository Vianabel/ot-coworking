import {BadRequestException, Injectable} from '@nestjs/common';
import {FeedbackDto} from "./feedback.dto";
import {PrismaService} from "../prisma.service";

@Injectable()
export class FeedbackService {
    constructor(private readonly prisma: PrismaService) {}

    async createFeedback(roleId: string, dto: FeedbackDto, coworkingId: number) {
        console.log(roleId)
        const client = await this.prisma.client.findUnique({
            where: { id:roleId },
        });

        console.log(client)

        if (!client) {
            throw new BadRequestException('Client not found');
        }

        const rentalRecord = await this.prisma.rentalRecord.findFirst({
            where: {
                clientId: roleId,
                coworkingId: coworkingId,
                status: 'completed',
            },
        });

        if(!rentalRecord){
            throw new BadRequestException('Запись об аренде не найдена')
        }

        const rentalDate = new Date(rentalRecord.date_of_rent);
        const today = new Date();

        const rentalDateOnly = new Date(rentalDate.getFullYear(), rentalDate.getMonth(), rentalDate.getDate());
        const todayOnly = new Date(today.getFullYear(), today.getMonth(), today.getDate());

        if (rentalDateOnly <= todayOnly) {
            throw new BadRequestException('Вы можете оставить отзыв на следующий день после аренды')
        }

        if (!rentalRecord) {
            throw new BadRequestException('Вы можете оставить отзыв только если вы арендовали данный коворкинг');
        }

        const existingFeedback = await this.prisma.feedback.findFirst({
            where: {
                coworkingId:coworkingId,
                clientId: roleId,
            },
        })

        if(existingFeedback){
            throw new BadRequestException('Вы можете оставить только 1 отзыв на коворкинг')
        }

        const feedback = await this.prisma.feedback.create({
            data: {
                clientId: roleId,
                coworkingId: coworkingId,
                feedbackText: dto.feedbackText,
                rating: dto.rating,
            },
        });

        return feedback;
    }

    async updateFeedback(feedbackId: number, roleId: string, dto: FeedbackDto) {
        const client = await this.prisma.client.findUnique({
            where: { id:roleId },
        });

        if (!client) {
            throw new BadRequestException('Client not found');
        }

        const feedback = await this.prisma.feedback.findUnique({
            where: { id: feedbackId },
        });

        if (!feedback || feedback.clientId !== roleId) {
            throw new BadRequestException('You can only edit your own feedback.');
        }

        const updatedFeedback = await this.prisma.feedback.update({
            where: { id: feedbackId },
            data: {
                feedbackText: dto.feedbackText,
                rating: dto.rating,
            },
        });

        return updatedFeedback;
    }

    async getFeedbacksByCoworking(coworkingId: number, page: number = 1, limit: number = 10) {
        const skip = (page - 1) * limit;
        const [feedbacks, total] = await Promise.all([
            this.prisma.feedback.findMany({
                where: { coworkingId },
                orderBy: { dateOfFeedback: 'desc' },
                skip,
                take: limit,
                include: {
                    Client: {
                        select: {
                            firstName: true
                        }
                    }
                }
            }),
            this.prisma.feedback.count({ where: { coworkingId } })
        ]);

        console.log(feedbacks)

        return {
            data: feedbacks.map(feedback => ({
                id: feedback.id,
                feedbackText: feedback.feedbackText,
                rating: feedback.rating,
                dateOfFeedback: feedback.dateOfFeedback,
                clientId: feedback.clientId,
                firstName: feedback.Client?.firstName || 'Аноним'
            })),
            total,
            page,
            totalPages: Math.ceil(total / limit),
        };
    }

    async deleteFeedback(feedbackId: number, roleId: string) {
        const feedback = await this.prisma.feedback.findUnique({
            where: { id: feedbackId },
        });

        if (!feedback || feedback.clientId !== roleId) {
            throw new BadRequestException('You can only delete your own feedback.');
        }

        await this.prisma.feedback.delete({
            where: { id: feedbackId },
        });

        return { message: 'Feedback successfully deleted' };
    }
}
