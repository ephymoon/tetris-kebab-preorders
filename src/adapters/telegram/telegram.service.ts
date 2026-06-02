import { Injectable, Logger, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { OrderStatus } from '@prisma/client';
import { Context, Markup, Telegraf } from 'telegraf';
import { AdminService } from '../../application/admin/admin.service';
import { CartsService } from '../../application/carts/carts.service';
import { CustomersService } from '../../application/customers/customers.service';
import { MenuService } from '../../application/menu/menu.service';
import { OrdersService } from '../../application/orders/orders.service';
import { PaymentsService } from '../../application/payments/payments.service';
import { PickupSlotsService } from '../../application/pickup-slots/pickup-slots.service';
import { SupportMessagesService } from '../../application/support-messages/support-messages.service';
import { BusinessError } from '../../common/errors/business-error';
import { formatMoney } from '../../common/utils/money';
import { adminKeyboard, mainKeyboard } from './keyboards';
import { formatCart, formatSlot } from './texts';

@Injectable()
export class TelegramService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(TelegramService.name);
  private bot?: Telegraf;
  private supportMode = new Set<number>();

  constructor(
    private readonly config: ConfigService,
    private readonly customers: CustomersService,
    private readonly menu: MenuService,
    private readonly carts: CartsService,
    private readonly slots: PickupSlotsService,
    private readonly orders: OrdersService,
    private readonly payments: PaymentsService,
    private readonly support: SupportMessagesService,
    private readonly admin: AdminService,
  ) {}

  async onModuleInit() {
    const token = this.config.get<string>('TELEGRAM_BOT_TOKEN');
    if (!token) {
      this.logger.warn('TELEGRAM_BOT_TOKEN is not set. Telegram adapter is disabled.');
      return;
    }

    this.bot = new Telegraf(token);
    this.registerHandlers(this.bot);
    await this.bot.launch();
    this.logger.log('Telegram bot started');
  }

  async onModuleDestroy() {
    this.bot?.stop('shutdown');
  }

  private registerHandlers(bot: Telegraf) {
    bot.start(async (ctx) => {
      await this.ensureCustomer(ctx);
      await ctx.reply('Tetris Kebab: предзаказ самовывоза. Среднее время приготовления 7-12 минут.', mainKeyboard());
    });

    bot.command('admin', async (ctx) => {
      const admin = await this.requireAdmin(ctx);
      await ctx.reply(`Панель кассира: ${admin.name}`, adminKeyboard());
    });
    bot.command('price', (ctx) => this.safeText(ctx, () => this.setItemPrice(ctx)));
    bot.command('toggle', (ctx) => this.safeText(ctx, () => this.toggleItem(ctx)));
    bot.command('close_slot', (ctx) => this.safeText(ctx, () => this.setSlotClosed(ctx, true)));
    bot.command('open_slot', (ctx) => this.safeText(ctx, () => this.setSlotClosed(ctx, false)));
    bot.command('capacity', (ctx) => this.safeText(ctx, () => this.setSlotCapacity(ctx)));

    bot.action('menu', (ctx) => this.safe(ctx, () => this.showCategories(ctx)));
    bot.action(/^cat:(.+)$/, (ctx) => this.safe(ctx, () => this.showCategory(ctx, ctx.match[1])));
    bot.action(/^item:(.+)$/, (ctx) => this.safe(ctx, () => this.showItem(ctx, ctx.match[1])));
    bot.action(/^add:(.+)$/, (ctx) => this.safe(ctx, () => this.addItem(ctx, ctx.match[1])));
    bot.action('cart', (ctx) => this.safe(ctx, () => this.showCart(ctx)));
    bot.action('checkout', (ctx) => this.safe(ctx, () => this.showSlots(ctx)));
    bot.action(/^slot:(.+)$/, (ctx) => this.safe(ctx, () => this.checkout(ctx, ctx.match[1])));
    bot.action('orders', (ctx) => this.safe(ctx, () => this.showOrders(ctx)));
    bot.action('support', (ctx) => this.safe(ctx, () => this.startSupport(ctx)));
    bot.action('admin_orders', (ctx) => this.safe(ctx, () => this.showAdminOrders(ctx)));
    bot.action(/^admin_next:(.+):(.+)$/, (ctx) => this.safe(ctx, () => this.adminNextStatus(ctx, ctx.match[1], ctx.match[2] as OrderStatus)));
    bot.action('admin_support', (ctx) => this.safe(ctx, () => this.showSupportMessages(ctx)));
    bot.action(/^pay:(.+)$/, (ctx) => this.safe(ctx, () => this.pay(ctx, ctx.match[1])));

    bot.on('text', async (ctx) => {
      if (!this.supportMode.has(ctx.from.id)) {
        return;
      }
      const customer = await this.ensureCustomer(ctx);
      await this.support.createCustomerMessage(customer.id, ctx.message.text);
      this.supportMode.delete(ctx.from.id);
      await ctx.reply('Сообщение отправлено администратору.', mainKeyboard());
    });
  }

  private async showCategories(ctx: Context) {
    const categories = await this.menu.getPublicMenu();
    await ctx.reply(
      'Выберите категорию:',
      Markup.inlineKeyboard(categories.map((category) => [Markup.button.callback(category.name, `cat:${category.id}`)])),
    );
  }

  private async showCategory(ctx: Context, categoryId: string) {
    const items = await this.menu.getCategoryItems(categoryId);
    await ctx.reply(
      'Выберите товар:',
      Markup.inlineKeyboard(items.map((item) => [Markup.button.callback(`${item.name} - ${formatMoney(item.basePrice)}`, `item:${item.id}`)])),
    );
  }

  private async showItem(ctx: Context, itemId: string) {
    const item = await this.menu.getItem(itemId);
    const modifiers = item.modifiers.map((modifier) => `${modifier.name} (${formatMoney(modifier.priceDelta)})`).join('\n');
    await ctx.reply(
      [`${item.name}`, item.description ?? '', `Цена: ${formatMoney(item.basePrice)}`, modifiers ? `Модификаторы доступны:\n${modifiers}` : ''].filter(Boolean).join('\n'),
      Markup.inlineKeyboard([[Markup.button.callback('Добавить', `add:${item.id}`)], [Markup.button.callback('Назад к меню', 'menu')]]),
    );
  }

  private async addItem(ctx: Context, itemId: string) {
    const customer = await this.ensureCustomer(ctx);
    await this.carts.addItem(customer.id, { menuItemId: itemId, quantity: 1, modifierIds: [] });
    await ctx.reply('Добавлено в корзину.', Markup.inlineKeyboard([[Markup.button.callback('Корзина', 'cart'), Markup.button.callback('Меню', 'menu')]]));
  }

  private async showCart(ctx: Context) {
    const customer = await this.ensureCustomer(ctx);
    const cart = await this.carts.getOrCreateActiveCart(customer.id);
    await ctx.reply(formatCart(cart), Markup.inlineKeyboard([[Markup.button.callback('Оформить', 'checkout')], [Markup.button.callback('Меню', 'menu')]]));
  }

  private async showSlots(ctx: Context) {
    const slots = await this.slots.listAvailable();
    const buttons = slots
      .filter((slot) => slot.reservedCount < slot.capacity)
      .slice(0, 8)
      .map((slot) => [Markup.button.callback(formatSlot(slot.slotStart, slot.slotEnd), `slot:${slot.id}`)]);
    await ctx.reply('Выберите время самовывоза:', Markup.inlineKeyboard(buttons));
  }

  private async checkout(ctx: Context, slotId: string) {
    const customer = await this.ensureCustomer(ctx);
    const result = await this.orders.checkout(customer.id, { slotId });
    await ctx.reply(
      `Заказ ${result.order.orderNumber} создан. Нужно внести mock-предоплату: ${formatMoney(result.payment.amount)}`,
      Markup.inlineKeyboard([[Markup.button.url('Открыть mock payment', result.payment.paymentUrl)], [Markup.button.callback('Подтвердить mock payment', `pay:${result.payment.externalPaymentId}`)]]),
    );
  }

  private async pay(ctx: Context, externalPaymentId: string) {
    const payment = await this.payments.confirmMockPayment(externalPaymentId);
    await ctx.reply(`Оплата получена. Заказ передан кассиру. Сумма: ${formatMoney(payment.amount)}`, mainKeyboard());
  }

  private async showOrders(ctx: Context) {
    const customer = await this.ensureCustomer(ctx);
    const orders = await this.orders.listCustomerOrders(customer.id);
    const text = orders.length
      ? orders.map((order) => `${order.orderNumber}: ${order.status}, ${formatMoney(order.totalAmount)}`).join('\n')
      : 'Заказов пока нет.';
    await ctx.reply(text, mainKeyboard());
  }

  private async startSupport(ctx: Context) {
    if (!ctx.from) {
      return;
    }
    this.supportMode.add(ctx.from.id);
    await ctx.reply('Напишите сообщение для администратора одним сообщением.');
  }

  private async showAdminOrders(ctx: Context) {
    const admin = await this.requireAdmin(ctx);
    const orders = await this.admin.listActiveOrders();
    if (!orders.length) {
      await ctx.reply('Активных оплаченных заказов нет.', adminKeyboard());
      return;
    }
    for (const order of orders) {
      const next = this.nextStatus(order.status);
      await ctx.reply(
        `${order.orderNumber}\n${order.status}\n${formatMoney(order.totalAmount)}\nСамовывоз: ${formatSlot(order.slot.slotStart, order.slot.slotEnd)}`,
        next ? Markup.inlineKeyboard([[Markup.button.callback(`Перевести в ${next}`, `admin_next:${order.id}:${next}`)]]) : adminKeyboard(),
      );
    }
    this.logger.debug(`Admin ${admin.id} viewed active orders`);
  }

  private async adminNextStatus(ctx: Context, orderId: string, status: OrderStatus) {
    const admin = await this.requireAdmin(ctx);
    const order = await this.admin.changeOrderStatus(orderId, status, admin.id);
    await ctx.reply(`Заказ ${order.orderNumber}: ${order.status}`, adminKeyboard());
  }

  private async showSupportMessages(ctx: Context) {
    await this.requireAdmin(ctx);
    const messages = await this.admin.listSupportMessages();
    await ctx.reply(
      messages.length ? messages.map((message) => `${message.customer.name ?? message.customerId}: ${message.messageText}`).join('\n\n') : 'Новых сообщений нет.',
      adminKeyboard(),
    );
  }

  private async setItemPrice(ctx: Context) {
    const admin = await this.requireAdmin(ctx);
    const [, itemId, rawPrice] = this.commandParts(ctx);
    const basePrice = Number(rawPrice);
    if (!itemId || !Number.isInteger(basePrice) || basePrice < 0) {
      await ctx.reply('Формат: /price itemId 390');
      return;
    }
    const item = await this.admin.updateMenuItem(itemId, { basePrice });
    await ctx.reply(`${admin.name}: цена "${item.name}" теперь ${formatMoney(item.basePrice)}`);
  }

  private async toggleItem(ctx: Context) {
    await this.requireAdmin(ctx);
    const [, itemId] = this.commandParts(ctx);
    if (!itemId) {
      await ctx.reply('Формат: /toggle itemId');
      return;
    }
    const item = await this.admin.getMenuItem(itemId);
    const updated = await this.admin.updateMenuItem(itemId, { isActive: !item.isActive });
    await ctx.reply(`${updated.name}: ${updated.isActive ? 'включен' : 'выключен'}`);
  }

  private async setSlotClosed(ctx: Context, isClosedManually: boolean) {
    await this.requireAdmin(ctx);
    const [, slotId] = this.commandParts(ctx);
    if (!slotId) {
      await ctx.reply(isClosedManually ? 'Формат: /close_slot slotId' : 'Формат: /open_slot slotId');
      return;
    }
    const slot = await this.admin.updateSlot(slotId, { isClosedManually });
    await ctx.reply(`${formatSlot(slot.slotStart, slot.slotEnd)}: ${slot.isClosedManually ? 'закрыт' : 'открыт'}`);
  }

  private async setSlotCapacity(ctx: Context) {
    await this.requireAdmin(ctx);
    const [, slotId, rawCapacity] = this.commandParts(ctx);
    const capacity = Number(rawCapacity);
    if (!slotId || !Number.isInteger(capacity) || capacity < 0) {
      await ctx.reply('Формат: /capacity slotId 4');
      return;
    }
    const slot = await this.admin.updateSlot(slotId, { capacity });
    await ctx.reply(`${formatSlot(slot.slotStart, slot.slotEnd)}: лимит ${slot.capacity}`);
  }

  private async ensureCustomer(ctx: Context) {
    if (!ctx.from || !ctx.chat) {
      throw new BusinessError('Telegram profile is unavailable');
    }
    return this.customers.upsertTelegramCustomer({
      telegramUserId: String(ctx.from.id),
      telegramChatId: String(ctx.chat.id),
      username: ctx.from.username,
      displayName: [ctx.from.first_name, ctx.from.last_name].filter(Boolean).join(' '),
    });
  }

  private async requireAdmin(ctx: Context) {
    if (!ctx.from) {
      throw new BusinessError('Telegram profile is unavailable');
    }
    const admin = await this.customers.findAdminByTelegramId(String(ctx.from.id));
    if (!admin) {
      throw new BusinessError('Нет доступа к панели кассира');
    }
    return admin;
  }

  private nextStatus(status: OrderStatus): OrderStatus | null {
    const flow: OrderStatus[] = ['paid', 'accepted', 'in_preparation', 'ready_for_pickup', 'completed'];
    const index = flow.indexOf(status);
    return index >= 0 && index < flow.length - 1 ? flow[index + 1] : null;
  }

  private async safe(ctx: Context, action: () => Promise<void>) {
    try {
      await ctx.answerCbQuery().catch(() => undefined);
      await action();
    } catch (error) {
      const message = error instanceof BusinessError ? error.publicMessage : 'Не удалось выполнить действие. Попробуйте еще раз.';
      this.logger.error(error);
      await ctx.reply(message);
    }
  }

  private async safeText(ctx: Context, action: () => Promise<void>) {
    try {
      await action();
    } catch (error) {
      const message = error instanceof BusinessError ? error.publicMessage : 'Не удалось выполнить действие. Попробуйте еще раз.';
      this.logger.error(error);
      await ctx.reply(message);
    }
  }

  private commandParts(ctx: Context) {
    const text = (ctx.message as { text?: string } | undefined)?.text;
    return text ? text.trim().split(/\s+/) : [];
  }
}
