import { Module } from '@nestjs/common';
import { PaymentInfrastructureModule } from '../../infrastructure/payment/payment.module';
import { CartsModule } from '../carts/carts.module';
import { PickupSlotsModule } from '../pickup-slots/pickup-slots.module';
import { OrdersService } from './orders.service';

@Module({
  imports: [CartsModule, PickupSlotsModule, PaymentInfrastructureModule],
  providers: [OrdersService],
  exports: [OrdersService],
})
export class OrdersModule {}
