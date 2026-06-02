import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { TelegramModule } from './adapters/telegram/telegram.module';
import { validateConfig } from './common/config/env.validation';
import { AdminModule } from './application/admin/admin.module';
import { CartsModule } from './application/carts/carts.module';
import { CustomersModule } from './application/customers/customers.module';
import { MenuModule } from './application/menu/menu.module';
import { NotificationsModule } from './application/notifications/notifications.module';
import { OrdersModule } from './application/orders/orders.module';
import { PaymentsModule } from './application/payments/payments.module';
import { PickupSlotsModule } from './application/pickup-slots/pickup-slots.module';
import { SupportMessagesModule } from './application/support-messages/support-messages.module';
import { PrismaModule } from './infrastructure/prisma/prisma.module';
import { HttpModule } from './presentation/http/http.module';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true, validate: validateConfig }),
    PrismaModule,
    CustomersModule,
    MenuModule,
    CartsModule,
    PickupSlotsModule,
    OrdersModule,
    PaymentsModule,
    NotificationsModule,
    SupportMessagesModule,
    AdminModule,
    HttpModule,
    TelegramModule,
  ],
})
export class AppModule {}
