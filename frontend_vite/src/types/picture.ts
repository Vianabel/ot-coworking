export interface Picture {
    id: number;
    linkToPicture: string;
    coworkingId: number;
}

export interface CreatePictureDto {
    linkToPicture: string;
    coworkingId: number;
}

export interface UpdatePictureDto extends CreatePictureDto {}

export interface DeletePictureDto {
    id: number;
}