import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../infrastructure/prisma/prisma.service';

@Injectable()
export class NotificationsService {
  constructor(private readonly prisma: PrismaService) {}

  async recordOrderPaid(orderId: string) {
    const order = await this.prisma.order.findUnique({ where: { id: orderId } });
    if (!order) {
      return null;
    }
    return this.prisma.notification.create({
      data: {
        customerId: order.customerId,
        orderId,
        type: 'order_paid',
        payloadJson: { orderNumber: order.orderNumber, totalAmount: order.totalAmount },
        deliveryStatus: 'created',
      },
    });
  }
}
