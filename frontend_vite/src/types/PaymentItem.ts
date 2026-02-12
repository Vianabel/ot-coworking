export interface PaymentItem {
    rentalId: number;
    coworkingId: number;
    coworkingName: string;
    pricePerHour: number;
    dateOfRent: Date;
    timeStart: Date;
    timeEnd: Date;
    amount: number;
    paymentId: string | null;
    status: string;
    isCurrent: boolean;
}