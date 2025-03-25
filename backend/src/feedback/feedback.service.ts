import {BadRequestException, Injectable} from '@nestjs/common';
import {FeedbackDto} from "./feedback.dto";
import {PrismaService} from "../prisma.service";

@Injectable()
export class FeedbackService {
    constructor(private readonly prisma: PrismaService) {}

    async createFeedback(clientId: string, dto: FeedbackDto) {
        const client = await this.prisma.client.findUnique({
            where: { userId:clientId },
        });

        if (!client) {
            throw new BadRequestException('Client not found');
        }

        clientId = client.id;

        const rentalRecord = await this.prisma.rentalRecord.findFirst({
            where: {
                clientId,
                coworkingId: dto.coworkingId,
                status: 'done',
            },
        });

        if (!rentalRecord) {
            throw new BadRequestException('You can only leave feedback for coworkings you have rented.');
        }

        const feedback = await this.prisma.feedback.create({
            data: {
                clientId,
                coworkingId: dto.coworkingId,
                feedbackText: dto.feedbackText,
                rating: dto.rating,
            },
        });

        return feedback;
    }

    async updateFeedback(feedbackId: number, clientId: string, dto: FeedbackDto) {
        const client = await this.prisma.client.findUnique({
            where: { userId:clientId },
        });

        if (!client) {
            throw new BadRequestException('Client not found');
        }

        clientId = client.id;

        const feedback = await this.prisma.feedback.findUnique({
            where: { id: feedbackId },
        });

        if (!feedback || feedback.clientId !== clientId) {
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

    async getFeedbacksByCoworking(coworkingId: number) {
        const feedbacks = await this.prisma.feedback.findMany({
            where: { coworkingId },
            orderBy: { dateOfFeedback: 'desc' },
        });

        return feedbacks.map(feedback => ({
            id: feedback.id,
            feedbackText: feedback.feedbackText,
            rating: feedback.rating,
            dateOfFeedback: feedback.dateOfFeedback,
        }));
    }
}
