import { Picture } from '@prisma/client';

export interface CoworkingWithPicture {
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
}
