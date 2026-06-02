import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { BusinessError } from '../../common/errors/business-error';
import { slotHasCapacity } from '../../domain/slot-rules';
import { PrismaService } from '../../infrastructure/prisma/prisma.service';

@Injectable()
export class PickupSlotsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly config: ConfigService,
  ) {}

  async releaseExpiredReservations() {
    const expired = await this.prisma.slotReservation.findMany({
      where: { status: 'active', expiresAt: { lt: new Date() } },
    });

    for (const reservation of expired) {
      await this.prisma.$transaction([
        this.prisma.slotReservation.update({ where: { id: reservation.id }, data: { status: 'expired' } }),
        this.prisma.pickupSlot.update({
          where: { id: reservation.slotId },
          data: { reservedCount: { decrement: 1 } },
        }),
      ]);
    }
  }

  async listAvailable() {
    await this.releaseExpiredReservations();
    const now = new Date();
    return this.prisma.pickupSlot.findMany({
      where: { slotStart: { gt: now }, isClosedManually: false },
      orderBy: { slotStart: 'asc' },
      take: 20,
    });
  }

  async reserve(slotId: string, customerId: string, cartId: string) {
    await this.releaseExpiredReservations();
    const minutes = this.config.get<number>('SLOT_RESERVATION_MINUTES', 10);
    const expiresAt = new Date(Date.now() + minutes * 60 * 1000);

    return this.prisma.$transaction(async (tx) => {
      const slot = await tx.pickupSlot.findUnique({ where: { id: slotId } });
      if (!slot || slot.isClosedManually || slot.slotStart <= new Date()) {
        throw new BusinessError('Слот самовывоза недоступен');
      }
      if (!slotHasCapacity(slot.capacity, slot.reservedCount)) {
        throw new BusinessError('В этом слоте больше нет мест');
      }

      const activeReservations = await tx.slotReservation.findMany({
        where: { customerId, cartId, status: 'active' },
      });
      for (const activeReservation of activeReservations) {
        await tx.slotReservation.update({ where: { id: activeReservation.id }, data: { status: 'cancelled' } });
        await tx.pickupSlot.update({
          where: { id: activeReservation.slotId },
          data: { reservedCount: { decrement: 1 } },
        });
      }

      const reservation = await tx.slotReservation.create({
        data: { slotId, customerId, cartId, expiresAt },
      });
      await tx.pickupSlot.update({
        where: { id: slotId },
        data: { reservedCount: { increment: 1 } },
      });
      return reservation;
    });
  }

  async updateSlot(slotId: string, input: { capacity?: number; isClosedManually?: boolean }) {
    return this.prisma.pickupSlot.update({ where: { id: slotId }, data: input });
  }
}
