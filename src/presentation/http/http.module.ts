import { Module } from '@nestjs/common';
import { AdminModule } from '../../application/admin/admin.module';
import { CartsModule } from '../../application/carts/carts.module';
import { CustomersModule } from '../../application/customers/customers.module';
import { MenuModule } from '../../application/menu/menu.module';
import { OrdersModule } from '../../application/orders/orders.module';
import { PaymentsModule } from '../../application/payments/payments.module';
import { PickupSlotsModule } from '../../application/pickup-slots/pickup-slots.module';
import { SupportMessagesModule } from '../../application/support-messages/support-messages.module';
import { AdminController } from './controllers/admin.controller';
import { CartController } from './controllers/cart.controller';
import { HealthController } from './controllers/health.controller';
import { MenuController } from './controllers/menu.controller';
import { OrdersController } from './controllers/orders.controller';
import { PaymentsController } from './controllers/payments.controller';
import { PickupSlotsController } from './controllers/pickup-slots.controller';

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
  controllers: [
    HealthController,
    MenuController,
    CartController,
    OrdersController,
    PickupSlotsController,
    PaymentsController,
    AdminController,
  ],
})
export class HttpModule {}
