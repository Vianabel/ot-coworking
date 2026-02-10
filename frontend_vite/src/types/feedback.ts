export interface Feedback {
    id: number;
    feedbackText: string;
    rating: number;
    dateOfFeedback: string;
    userId: string;
    name: string;
    likes: number;
    dislikes: number;
    userReaction: 'LIKE' | 'DISLIKE' | null;
    media: FeedbackMedia[];
}

export interface FeedbackMedia {
    id: number;
    feedbackId: number;
    mediaUrl: string;
    mediaType: 'PHOTO' | 'VIDEO';
    thumbnailUrl?: string;
    createdAt: string;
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

export interface CreateFeedbackWithMediaDto extends FeedbackDto {
    photos?: File[];
    video?: File;
    deletedMediaIds?: number[];
}