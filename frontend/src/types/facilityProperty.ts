export interface FacilityProperty {
    id: number;
    name: string;
    value: string;
    facilityTypeId: number;
}

export interface CreateFacilityPropertyDto {
    name: string;
    value: string;
    facilityTypeId: number;
}

export interface UpdateFacilityPropertyDto {
    name: string;
    value: string;
}
