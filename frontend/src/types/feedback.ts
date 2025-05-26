export interface Feedback {
    id: number;
    feedbackText: string;
    rating: number;
    dateOfFeedback: Date;
    clientId: string;
    coworkingId: number;
    firstName?: string;
}

export interface FeedbackDto {
    feedbackText: string;
    rating: number;
}

export interface FeedbackPagination {
    data: Feedback[];
    total: number;
    page: number;
    totalPages: number;
}