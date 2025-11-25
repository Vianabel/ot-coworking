export interface Picture {
    id: number;
    linkToPicture: string;
}

export interface Coworking {
    id: number;
    name: string;
    description: string;
    capacity: number;
    openingTime: string;
    closingTime: string;
    dateWhenOpen: string;
    status: boolean;
    price: number;
    locationId: number;
    categoryId: number;
    avgRating: number;
    ratingCount: number;
    Pictures?: Picture[];
    Location?: CoworkingLocation;
}

export interface CoworkingLocation {
    id: number;
    country: string;
    city: string;
    street: string;
    latitude: number;
    longitude: number;
    addres: string;
}

export interface CreateCoworkingDto {
    name: string;
    capacity: number;
    openingTime: string;
    closingTime: string;
    description: string;
    dateWhenOpen: string;
    status: boolean;
    price: number;
    locationId: number;
    categoryId: number;
}

export interface UpdateCoworkingDto extends CreateCoworkingDto {}