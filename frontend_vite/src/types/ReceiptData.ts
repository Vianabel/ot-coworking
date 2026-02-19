export interface ReceiptItem {
    description: string;
    quantity: number;
    amount: {
        value: string;
        currency: string;
    };
    vat_code: number;
    payment_subject: string;
    payment_mode: string;
    payment_subject_industry_details: any[];
}

export interface Settlement {
    type: string;
    amount: {
        value: string;
        currency: string;
    };
}

export interface ReceiptData {
    id: string;
    paymentNumber: number;
    type: string;
    payment_id: string;
    status: string;
    fiscal_document_number: string;
    fiscal_storage_number: string;
    fiscal_attribute: string;
    registered_at: string;
    fiscal_provider_id: string;
    items: ReceiptItem[];
    settlements: Settlement[];
    receipt_industry_details: any[];

    dateOfRent?: string;
    timeStart?: string;
    timeEnd?: string;
    userId?: string;
}
