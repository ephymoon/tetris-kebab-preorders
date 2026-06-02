import { Module } from '@nestjs/common';
import { MenuModule } from '../menu/menu.module';
import { OrdersModule } from '../orders/orders.module';
import { PickupSlotsModule } from '../pickup-slots/pickup-slots.module';
import { SupportMessagesModule } from '../support-messages/support-messages.module';
import { AdminService } from './admin.service';

@Module({
  imports: [OrdersModule, MenuModule, PickupSlotsModule, SupportMessagesModule],
  providers: [AdminService],
  exports: [AdminService],
})
export class AdminModule {}
