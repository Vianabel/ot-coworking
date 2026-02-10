export interface Feedback {
    id: number;
    feedbackText: string;
    rating: number;
    dateOfFeedback: Date;
    userId: string;
    coworkingId: number;
    name?: string;
    likes: number;
    dislikes: number;
    userReaction?: 'LIKE' | 'DISLIKE' | null;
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