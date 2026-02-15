export interface CreatePaymentPayload {
  amount: number;
  description: string;
  customerEmail: string;
  metadata?: Record<string, any>;
  returnUrl: string;
}

export interface PaymentResponse {
  id: string;
  status: string;
  confirmationUrl?: string;
}

export interface RefundPayload {
  paymentId: string;
  amount: number;
  customerEmail: string;
  description?: string;
}

export interface ReceiptPayload {
  paymentId: string;
  type: 'payment' | 'refund';
  customerEmail: string;
  items: Array<{
    description: string;
    amount: number;
    quantity?: number;
  }>;
}

export interface PaymentGateway {
  createPayment(payload: CreatePaymentPayload): Promise<PaymentResponse>;
  cancelPayment(paymentId: string): Promise<void>;
  createRefund(payload: RefundPayload): Promise<{ id: string }>;
  createReceipt(payload: ReceiptPayload): Promise<{ id: string }>;
  getPaymentDetails(paymentId: string): Promise<{ status: string }>;
  getReceipt(receiptId: string): Promise<any>;
}
