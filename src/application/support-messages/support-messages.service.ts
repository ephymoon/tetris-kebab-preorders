import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../infrastructure/prisma/prisma.service';

@Injectable()
export class SupportMessagesService {
  constructor(private readonly prisma: PrismaService) {}

  async createCustomerMessage(customerId: string, messageText: string, orderId?: string) {
    return this.prisma.supportMessage.create({
      data: {
        customerId,
        orderId,
        direction: 'customer_to_admin',
        messageText,
      },
    });
  }

  async listNew() {
    return this.prisma.supportMessage.findMany({
      where: { status: 'new' },
      orderBy: { createdAt: 'asc' },
      include: { customer: true, order: true },
    });
  }
}
