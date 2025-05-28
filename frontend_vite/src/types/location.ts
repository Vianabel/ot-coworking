export interface Location {
    id: number;
    country: string;
    city: string;
    street: string;
    latitude: number;
    longitude: number;
    addres: string;
}

export interface CreateLocationDto {
    country: string;
    city: string;
    street: string;
    latitude: number;
    longitude: number;
    addres: string;
}

export interface UpdateLocationDto extends CreateLocationDto {}
