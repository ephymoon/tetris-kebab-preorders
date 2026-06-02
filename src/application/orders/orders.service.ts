import { Injectable } from '@nestjs/common';
import { OrderStatus, Prisma } from '@prisma/client';
import { BusinessError } from '../../common/errors/business-error';
import { canMoveOrder } from '../../domain/order-status';
import { MockPaymentProvider } from '../../infrastructure/payment/mock-payment.provider';
import { PrismaService } from '../../infrastructure/prisma/prisma.service';
import { CartsService } from '../carts/carts.service';
import { PickupSlotsService } from '../pickup-slots/pickup-slots.service';
import { CheckoutDto } from './dto';

@Injectable()
export class OrdersService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly carts: CartsService,
    private readonly slots: PickupSlotsService,
    private readonly paymentProvider: MockPaymentProvider,
  ) {}

  async checkout(customerId: string, input: CheckoutDto) {
    const cart = await this.carts.getActiveCart(customerId);
    if (!cart || cart.items.length === 0) {
      throw new BusinessError('Корзина пуста');
    }

    const refreshedItems = await this.repriceCart(cart.id);
    const totalAmount = refreshedItems.reduce((sum, item) => sum + item.unitPriceSnapshot * item.quantity, 0);
    const reservation = await this.slots.reserve(input.slotId, customerId, cart.id);
    const orderNumber = await this.nextOrderNumber();

    return this.prisma.$transaction(async (tx) => {
      const order = await tx.order.create({
        data: {
          orderNumber,
          customerId,
          slotId: input.slotId,
          status: 'awaiting_payment',
          paymentStatus: 'pending',
          totalAmount,
          comment: input.comment,
          items: {
            create: refreshedItems.map((item) => ({
              menuItemId: item.menuItemId,
              itemNameSnapshot: item.itemNameSnapshot,
              unitPriceSnapshot: item.unitPriceSnapshot,
              quantity: item.quantity,
              lineTotal: item.unitPriceSnapshot * item.quantity,
              comment: item.comment,
              modifiers: {
                create: item.modifiers.map((modifier) => ({
                  modifierId: modifier.modifierId,
                  modifierNameSnapshot: modifier.modifierNameSnapshot,
                  priceDeltaSnapshot: modifier.priceDeltaSnapshot,
                })),
              },
            })),
          },
          history: {
            create: { oldStatus: null, newStatus: 'awaiting_payment', changedByType: 'system' },
          },
        },
        include: { items: { include: { modifiers: true } }, payments: true, slot: true },
      });

      const paymentData = this.paymentProvider.createPayment(order.id, totalAmount);
      const payment = await tx.payment.create({
        data: {
          orderId: order.id,
          provider: paymentData.provider,
          externalPaymentId: paymentData.externalPaymentId,
          method: paymentData.method,
          amount: totalAmount,
          status: paymentData.status,
          paymentUrl: paymentData.paymentUrl,
          idempotencyKey: paymentData.idempotencyKey,
        },
      });

      await tx.slotReservation.update({
        where: { id: reservation.id },
        data: { orderId: order.id },
      });
      await tx.cart.update({ where: { id: cart.id }, data: { status: 'checked_out' } });
      return { order, payment };
    });
  }

  async listCustomerOrders(customerId: string) {
    return this.prisma.order.findMany({
      where: { customerId },
      orderBy: { createdAt: 'desc' },
      include: { slot: true, items: { include: { modifiers: true } }, payments: true },
    });
  }

  async listActiveOrders() {
    return this.prisma.order.findMany({
      where: { status: { in: ['paid', 'accepted', 'in_preparation', 'ready_for_pickup'] } },
      orderBy: { createdAt: 'asc' },
      include: { customer: true, slot: true, items: { include: { modifiers: true } } },
    });
  }

  async changeStatus(orderId: string, newStatus: OrderStatus, actorType: string, actorId?: string, comment?: string) {
    const order = await this.prisma.order.findUnique({ where: { id: orderId } });
    if (!order) {
      throw new BusinessError('Заказ не найден');
    }
    if (!canMoveOrder(order.status, newStatus)) {
      throw new BusinessError(`Недопустимый переход статуса: ${order.status} -> ${newStatus}`);
    }

    return this.prisma.order.update({
      where: { id: orderId },
      data: {
        status: newStatus,
        history: {
          create: {
            oldStatus: order.status,
            newStatus,
            changedByType: actorType,
            changedById: actorId,
            comment,
          },
        },
      },
      include: { slot: true, items: { include: { modifiers: true } } },
    });
  }

  private async repriceCart(cartId: string) {
    const cartItems = await this.prisma.cartItem.findMany({
      where: { cartId },
      include: { modifiers: true },
    });

    const refreshed: Array<Prisma.CartItemGetPayload<{ include: { modifiers: true } }>> = [];
    for (const cartItem of cartItems) {
      const menuItem = await this.prisma.menuItem.findFirst({
        where: { id: cartItem.menuItemId, isActive: true },
        include: { modifiers: true },
      });
      if (!menuItem) {
        throw new BusinessError(`Товар "${cartItem.itemNameSnapshot}" больше недоступен`);
      }

      const modifierIds = cartItem.modifiers.map((modifier) => modifier.modifierId);
      const activeModifiers = menuItem.modifiers.filter((modifier) => modifierIds.includes(modifier.id) && modifier.isActive);
      if (activeModifiers.length !== modifierIds.length) {
        throw new BusinessError(`Модификатор для "${menuItem.name}" больше недоступен`);
      }

      const unitPriceSnapshot = menuItem.basePrice + activeModifiers.reduce((sum, modifier) => sum + modifier.priceDelta, 0);
      refreshed.push({
        ...cartItem,
        itemNameSnapshot: menuItem.name,
        unitPriceSnapshot,
        modifiers: activeModifiers.map((modifier) => ({
          id: cartItem.modifiers.find((link) => link.modifierId === modifier.id)?.id ?? modifier.id,
          cartItemId: cartItem.id,
          modifierId: modifier.id,
          modifierNameSnapshot: modifier.name,
          priceDeltaSnapshot: modifier.priceDelta,
        })),
      });
    }
    return refreshed;
  }

  private async nextOrderNumber() {
    const today = new Date().toISOString().slice(0, 10).replace(/-/g, '');
    const count = await this.prisma.order.count({
      where: { createdAt: { gte: new Date(new Date().setHours(0, 0, 0, 0)) } },
    });
    return `TK-${today}-${String(count + 1).padStart(4, '0')}`;
  }
}
