export interface Location {
    id: number;
    latitude: number;
    longitude: number;
    addres: string;
}

export interface CreateLocationDto {
    latitude: number;
    longitude: number;
    addres: string;
}

export interface UpdateLocationDto extends CreateLocationDto {}
