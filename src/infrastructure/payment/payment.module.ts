import { Module } from '@nestjs/common';
import { MockPaymentProvider } from './mock-payment.provider';

@Module({
  providers: [MockPaymentProvider],
  exports: [MockPaymentProvider],
})
export class PaymentInfrastructureModule {}
