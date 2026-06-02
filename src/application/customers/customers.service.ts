import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../infrastructure/prisma/prisma.service';

export interface TelegramCustomerInput {
  telegramUserId: string;
  telegramChatId: string;
  username?: string;
  displayName?: string;
}

@Injectable()
export class CustomersService {
  constructor(private readonly prisma: PrismaService) {}

  async upsertTelegramCustomer(input: TelegramCustomerInput) {
    const account = await this.prisma.telegramAccount.findUnique({
      where: { telegramUserId: input.telegramUserId },
      include: { customer: true },
    });

    if (account) {
      await this.prisma.telegramAccount.update({
        where: { id: account.id },
        data: {
          telegramChatId: input.telegramChatId,
          username: input.username,
          displayName: input.displayName,
          isActive: true,
        },
      });
      return account.customer;
    }

    return this.prisma.customer.create({
      data: {
        name: input.displayName,
        telegramAccounts: {
          create: {
            telegramUserId: input.telegramUserId,
            telegramChatId: input.telegramChatId,
            username: input.username,
            displayName: input.displayName,
          },
        },
      },
    });
  }

  async findAdminByTelegramId(telegramUserId: string) {
    return this.prisma.adminUser.findFirst({
      where: { telegramUserId, isActive: true },
    });
  }
}
