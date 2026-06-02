import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { customAlphabet } from 'nanoid';

const nanoid = customAlphabet('1234567890abcdefghijklmnopqrstuvwxyz', 16);

@Injectable()
export class MockPaymentProvider {
  constructor(private readonly config: ConfigService) {}

  createPayment(orderId: string, amount: number) {
    const externalPaymentId = `mock_${nanoid()}`;
    const baseUrl = this.config.get<string>('MOCK_PAYMENT_BASE_URL', 'http://localhost:3000/payments/mock');
    return {
      provider: 'mock-payment',
      externalPaymentId,
      amount,
      method: 'mock',
      status: 'pending' as const,
      paymentUrl: `${baseUrl}/${externalPaymentId}`,
      idempotencyKey: `${orderId}:${amount}`,
    };
  }
}
