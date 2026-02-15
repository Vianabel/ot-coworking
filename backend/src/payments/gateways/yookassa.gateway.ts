import { Injectable } from '@nestjs/common';
import { HttpService } from '@nestjs/axios';
import { lastValueFrom } from 'rxjs';
import * as crypto from 'crypto';
import {
  PaymentGateway,
  CreatePaymentPayload,
  PaymentResponse,
  RefundPayload,
  ReceiptPayload,
} from './payment-gateway.interface';

@Injectable()
export class YooKassaGateway implements PaymentGateway {
  private readonly baseUrl = 'https://api.yookassa.ru/v3';
  private readonly authString: string;

  constructor(private readonly httpService: HttpService) {
    const shopId = process.env.YOOKASSA_SHOP_ID;
    const secretKey = process.env.YOOKASSA_SECRET_KEY;
    this.authString = Buffer.from(`${shopId}:${secretKey}`).toString('base64');
  }

  private async request(
    method: string,
    path: string,
    data?: any,
    idempotenceKey?: string,
  ) {
    const headers: Record<string, string> = {
      Authorization: `Basic ${this.authString}`,
      'Content-Type': 'application/json',
    };
    if (idempotenceKey) {
      headers['Idempotence-Key'] = idempotenceKey;
    }

    const url = `${this.baseUrl}${path}`;
    const response = await lastValueFrom(
      this.httpService.request({ method, url, data, headers }),
    );
    return response.data;
  }

  async createPayment(payload: CreatePaymentPayload): Promise<PaymentResponse> {
    const data = {
      amount: { value: payload.amount.toFixed(2), currency: 'RUB' },
      capture: true,
      confirmation: {
        type: 'redirect',
        return_url: payload.returnUrl,
      },
      description: payload.description,
      metadata: payload.metadata,
      receipt: {
        customer: { email: payload.customerEmail },
        items: [
          {
            description: payload.description,
            quantity: 1,
            amount: { value: payload.amount.toFixed(2), currency: 'RUB' },
            vat_code: 1,
            payment_subject: 'service',
          },
        ],
      },
    };

    const response = await this.request(
      'POST',
      '/payments',
      data,
      crypto.randomUUID(),
    );
    return {
      id: response.id,
      status: response.status,
      confirmationUrl: response.confirmation?.confirmation_url,
    };
  }

  async cancelPayment(paymentId: string): Promise<void> {
    await this.request(
      'POST',
      `/payments/${paymentId}/cancel`,
      null,
      crypto.randomUUID(),
    );
  }

  async createRefund(payload: RefundPayload): Promise<{ id: string }> {
    const data = {
      amount: { value: payload.amount.toFixed(2), currency: 'RUB' },
      payment_id: payload.paymentId,
      description: payload.description,
      receipt: {
        customer: { email: payload.customerEmail },
        items: [
          {
            description: payload.description || 'Возврат',
            quantity: 1,
            amount: { value: payload.amount.toFixed(2), currency: 'RUB' },
            vat_code: 1,
            payment_subject: 'service',
          },
        ],
      },
    };

    const response = await this.request(
      'POST',
      '/refunds',
      data,
      crypto.randomUUID(),
    );
    return { id: response.id };
  }

  async createReceipt(payload: ReceiptPayload): Promise<{ id: string }> {
    const data = {
      type: payload.type,
      payment_id: payload.paymentId,
      customer: { email: payload.customerEmail },
      items: payload.items.map((item) => ({
        description: item.description,
        quantity: item.quantity || 1,
        amount: { value: item.amount.toFixed(2), currency: 'RUB' },
        vat_code: 1,
        payment_mode: 'full_payment',
        payment_subject: 'service',
      })),
      settlements: [
        {
          type: 'cashless',
          amount: {
            value: payload.items
              .reduce((sum, i) => sum + i.amount, 0)
              .toFixed(2),
            currency: 'RUB',
          },
        },
      ],
      send: true,
    };

    const response = await this.request(
      'POST',
      '/receipts',
      data,
      crypto.randomUUID(),
    );
    return { id: response.id };
  }

  async getPaymentDetails(paymentId: string): Promise<{ status: string }> {
    const response = await this.request('GET', `/payments/${paymentId}`);
    return { status: response.status };
  }

  async getReceipt(receiptId: string): Promise<any> {
    const response = await this.request('GET', `/receipts/${receiptId}`);
    return response;
  }
}
