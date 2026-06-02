import { Injectable } from '@nestjs/common';
import { BusinessError } from '../../common/errors/business-error';
import { PrismaService } from '../../infrastructure/prisma/prisma.service';

@Injectable()
export class MenuService {
  constructor(private readonly prisma: PrismaService) {}

  async getPublicMenu() {
    return this.prisma.menuCategory.findMany({
      where: { isActive: true },
      orderBy: { sortOrder: 'asc' },
      include: {
        items: {
          where: { isActive: true },
          orderBy: { sortOrder: 'asc' },
          include: { modifiers: { where: { isActive: true }, orderBy: { sortOrder: 'asc' } } },
        },
      },
    });
  }

  async getCategoryItems(categoryId: string) {
    return this.prisma.menuItem.findMany({
      where: { categoryId, isActive: true },
      orderBy: { sortOrder: 'asc' },
      include: { modifiers: { where: { isActive: true }, orderBy: { sortOrder: 'asc' } } },
    });
  }

  async getItem(itemId: string) {
    const item = await this.prisma.menuItem.findFirst({
      where: { id: itemId, isActive: true },
      include: { modifiers: { where: { isActive: true }, orderBy: { sortOrder: 'asc' } } },
    });
    if (!item) {
      throw new BusinessError('Товар недоступен');
    }
    return item;
  }

  async getAdminItem(itemId: string) {
    const item = await this.prisma.menuItem.findUnique({ where: { id: itemId } });
    if (!item) {
      throw new BusinessError('Товар не найден');
    }
    return item;
  }

  async updateItem(itemId: string, input: { basePrice?: number; isActive?: boolean }) {
    const item = await this.prisma.menuItem.findUnique({ where: { id: itemId } });
    if (!item) {
      throw new BusinessError('Товар не найден');
    }
    return this.prisma.menuItem.update({ where: { id: itemId }, data: input });
  }
}
