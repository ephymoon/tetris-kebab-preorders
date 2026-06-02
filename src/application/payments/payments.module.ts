import { Module } from '@nestjs/common';
import { ReceiptInfrastructureModule } from '../../infrastructure/receipt/receipt.module';
import { NotificationsModule } from '../notifications/notifications.module';
import { PaymentsService } from './payments.service';

@Module({
  imports: [ReceiptInfrastructureModule, NotificationsModule],
  providers: [PaymentsService],
  exports: [PaymentsService],
})
export class PaymentsModule {}
