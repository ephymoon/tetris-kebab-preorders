import { Module } from '@nestjs/common';
import { MockReceiptProvider } from './mock-receipt.provider';

@Module({
  providers: [MockReceiptProvider],
  exports: [MockReceiptProvider],
})
export class ReceiptInfrastructureModule {}
