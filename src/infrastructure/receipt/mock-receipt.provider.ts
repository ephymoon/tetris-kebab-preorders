import { Injectable } from '@nestjs/common';
import { customAlphabet } from 'nanoid';

const nanoid = customAlphabet('1234567890abcdefghijklmnopqrstuvwxyz', 16);

@Injectable()
export class MockReceiptProvider {
  createReceipt(paymentId: string, amount: number) {
    return {
      provider: 'mock-receipt',
      externalReceiptId: `receipt_${nanoid()}`,
      payloadJson: {
        paymentId,
        amount,
        fiscalization: 'placeholder',
        message: 'Mock receipt created. Replace with online cash register integration later.',
      },
    };
  }
}
