import { Controller, Param, Post } from '@nestjs/common';
import { PaymentsService } from '../../../application/payments/payments.service';

@Controller('payments/mock')
export class PaymentsController {
  constructor(private readonly payments: PaymentsService) {}

  @Post(':externalPaymentId/confirm')
  confirm(@Param('externalPaymentId') externalPaymentId: string) {
    return this.payments.confirmMockPayment(externalPaymentId);
  }
}
