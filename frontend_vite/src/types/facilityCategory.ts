export interface FacilityCategory {
    id: number;
    name: string;
}

export interface CreateFacilityCategoryDto {
    name: string;
}

export interface UpdateFacilityCategoryDto extends CreateFacilityCategoryDto {}
