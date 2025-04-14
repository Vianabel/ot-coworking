export interface FacilityType {
    id: number;
    facilityCategoryId: number;
}

export interface CreateFacilityTypeDto {
    facilityCategoryId: number;
}

export interface UpdateFacilityTypeDto extends CreateFacilityTypeDto {}
