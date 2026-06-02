import { Injectable } from '@nestjs/common';
import { BusinessError } from '../../common/errors/business-error';
import { MockReceiptProvider } from '../../infrastructure/receipt/mock-receipt.provider';
import { PrismaService } from '../../infrastructure/prisma/prisma.service';
import { NotificationsService } from '../notifications/notifications.service';

@Injectable()
export class PaymentsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly receiptProvider: MockReceiptProvider,
    private readonly notifications: NotificationsService,
  ) {}

  async confirmMockPayment(externalPaymentId: string) {
    const payment = await this.prisma.payment.findUnique({
      where: { externalPaymentId },
      include: { order: true, receipt: true },
    });
    if (!payment) {
      throw new BusinessError('Платеж не найден');
    }
    if (payment.status === 'paid') {
      return payment;
    }

    const receiptData = this.receiptProvider.createReceipt(payment.id, payment.amount);
    const updatedPayment = await this.prisma.$transaction(async (tx) => {
      const paidPayment = await tx.payment.update({
        where: { id: payment.id },
        data: { status: 'paid', paidAt: new Date() },
        include: { order: true },
      });
      await tx.order.update({
        where: { id: payment.orderId },
        data: {
          status: 'paid',
          paymentStatus: 'paid',
          history: {
            create: {
              oldStatus: payment.order.status,
              newStatus: 'paid',
              changedByType: 'payment',
              changedById: payment.id,
            },
          },
        },
      });
      await tx.slotReservation.updateMany({
        where: { orderId: payment.orderId, status: 'active' },
        data: { status: 'consumed' },
      });
      await tx.receipt.create({
        data: {
          paymentId: payment.id,
          provider: receiptData.provider,
          externalReceiptId: receiptData.externalReceiptId,
          payloadJson: receiptData.payloadJson,
        },
      });
      return paidPayment;
    });

    await this.notifications.recordOrderPaid(updatedPayment.orderId);
    return updatedPayment;
  }
}
