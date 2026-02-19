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
    payments: Array<{
        paymentId: string;
        amount: number;
        createdAt: Date;
        receiptId?: string | null;
    }>;
    status: string;
    isCurrent: boolean;
    userId?: string;
}