import { Module } from '@nestjs/common';
import { AdminModule } from '../../application/admin/admin.module';
import { CartsModule } from '../../application/carts/carts.module';
import { CustomersModule } from '../../application/customers/customers.module';
import { MenuModule } from '../../application/menu/menu.module';
import { OrdersModule } from '../../application/orders/orders.module';
import { PaymentsModule } from '../../application/payments/payments.module';
import { PickupSlotsModule } from '../../application/pickup-slots/pickup-slots.module';
import { SupportMessagesModule } from '../../application/support-messages/support-messages.module';
import { TelegramService } from './telegram.service';

@Module({
  imports: [
    AdminModule,
    CartsModule,
    CustomersModule,
    MenuModule,
    OrdersModule,
    PaymentsModule,
    PickupSlotsModule,
    SupportMessagesModule,
  ],
  providers: [TelegramService],
})
export class TelegramModule {}
