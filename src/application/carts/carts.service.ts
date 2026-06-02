import { Injectable } from '@nestjs/common';
import { BusinessError } from '../../common/errors/business-error';
import { PrismaService } from '../../infrastructure/prisma/prisma.service';
import { AddCartItemDto } from './dto';

@Injectable()
export class CartsService {
  constructor(private readonly prisma: PrismaService) {}

  async getOrCreateActiveCart(customerId: string) {
    const cart = await this.prisma.cart.findFirst({
      where: { customerId, status: 'active' },
      include: this.cartInclude(),
    });
    if (cart) {
      return cart;
    }

    return this.prisma.cart.create({
      data: { customerId },
      include: this.cartInclude(),
    });
  }

  async getActiveCart(customerId: string) {
    return this.prisma.cart.findFirst({
      where: { customerId, status: 'active' },
      include: this.cartInclude(),
    });
  }

  async addItem(customerId: string, input: AddCartItemDto) {
    const item = await this.prisma.menuItem.findFirst({
      where: { id: input.menuItemId, isActive: true },
      include: { modifiers: true },
    });
    if (!item) {
      throw new BusinessError('Товар недоступен');
    }

    const modifiers = item.modifiers.filter((modifier) => input.modifierIds.includes(modifier.id) && modifier.isActive);
    if (modifiers.length !== input.modifierIds.length) {
      throw new BusinessError('Один из модификаторов недоступен');
    }

    const cart = await this.getOrCreateActiveCart(customerId);
    await this.prisma.cartItem.create({
      data: {
        cartId: cart.id,
        menuItemId: item.id,
        quantity: input.quantity,
        itemNameSnapshot: item.name,
        unitPriceSnapshot: item.basePrice + modifiers.reduce((sum, modifier) => sum + modifier.priceDelta, 0),
        comment: input.comment,
        modifiers: {
          create: modifiers.map((modifier) => ({
            modifierId: modifier.id,
            modifierNameSnapshot: modifier.name,
            priceDeltaSnapshot: modifier.priceDelta,
          })),
        },
      },
    });

    return this.getOrCreateActiveCart(customerId);
  }

  async removeItem(customerId: string, cartItemId: string) {
    const cart = await this.getActiveCart(customerId);
    if (!cart || !cart.items.some((item) => item.id === cartItemId)) {
      throw new BusinessError('Позиция корзины не найдена');
    }
    await this.prisma.cartItem.delete({ where: { id: cartItemId } });
    return this.getOrCreateActiveCart(customerId);
  }

  async clear(customerId: string) {
    const cart = await this.getActiveCart(customerId);
    if (!cart) {
      return null;
    }
    await this.prisma.cartItem.deleteMany({ where: { cartId: cart.id } });
    return this.getOrCreateActiveCart(customerId);
  }

  calculateCartTotal(cart: Awaited<ReturnType<CartsService['getOrCreateActiveCart']>>) {
    return cart.items.reduce((sum, item) => sum + item.unitPriceSnapshot * item.quantity, 0);
  }

  private cartInclude() {
    return {
      items: {
        orderBy: { createdAt: 'asc' as const },
        include: { modifiers: true },
      },
    };
  }
}
