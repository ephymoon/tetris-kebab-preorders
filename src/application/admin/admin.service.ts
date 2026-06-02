import { Injectable } from '@nestjs/common';
import { OrderStatus } from '@prisma/client';
import { MenuService } from '../menu/menu.service';
import { OrdersService } from '../orders/orders.service';
import { PickupSlotsService } from '../pickup-slots/pickup-slots.service';
import { SupportMessagesService } from '../support-messages/support-messages.service';

@Injectable()
export class AdminService {
  constructor(
    private readonly orders: OrdersService,
    private readonly menu: MenuService,
    private readonly slots: PickupSlotsService,
    private readonly support: SupportMessagesService,
  ) {}

  listActiveOrders() {
    return this.orders.listActiveOrders();
  }

  changeOrderStatus(orderId: string, status: OrderStatus, adminId: string, comment?: string) {
    return this.orders.changeStatus(orderId, status, 'admin', adminId, comment);
  }

  updateMenuItem(itemId: string, input: { basePrice?: number; isActive?: boolean }) {
    return this.menu.updateItem(itemId, input);
  }

  getMenuItem(itemId: string) {
    return this.menu.getAdminItem(itemId);
  }

  updateSlot(slotId: string, input: { capacity?: number; isClosedManually?: boolean }) {
    return this.slots.updateSlot(slotId, input);
  }

  listSupportMessages() {
    return this.support.listNew();
  }
}
