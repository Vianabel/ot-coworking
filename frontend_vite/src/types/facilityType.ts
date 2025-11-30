import { FacilityCategory } from './facilityCategory';
import { FacilityProperty } from './facilityProperty';

export interface FacilityType {
    id: number;
    facilityCategoryId: number;
    FacilityCategory?: FacilityCategory;
    Properties?: FacilityProperty[];
}

export interface CoworkingFacility {
    id: number;
    quantity: number;
    coworkingId: number;
    facilityTypeId: number;
    FacilityType: {
        id: number;
        facilityCategoryId: number;
        FacilityCategory?: {
            id: number;
            name: string;
        };
        Properties?: Array<{
            id: number;
            name: string;
            value: string;
            facilityTypeId: number;
        }>;
    };
}

export interface ApiCoworkingFacility {
    id: number;
    quantity: number;
    coworkingId: number;
    facilityTypeId: number;
    FacilityType: {
        id: number;
        facilityCategoryId: number;
        FacilityCategory?: {
            id: number;
            name: string;
        };
        Properties?: Array<{
            id: number;
            name: string;
            value: string;
            facilityTypeId: number;
        }>;
    };
}

export interface CreateFacilityTypeDto {
    facilityCategoryId: number;
}

export interface FacilityTypePagination {
    data: FacilityType[];
    total: number;
    page: number;
    totalPages: number;
}

export interface UpdateFacilityTypeDto extends CreateFacilityTypeDto {}

