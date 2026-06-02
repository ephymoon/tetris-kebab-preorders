import { Markup } from 'telegraf';

export const mainKeyboard = () =>
  Markup.inlineKeyboard([
    [Markup.button.callback('Меню', 'menu'), Markup.button.callback('Корзина', 'cart')],
    [Markup.button.callback('Мои заказы', 'orders'), Markup.button.callback('Написать администратору', 'support')],
  ]);

export const adminKeyboard = () =>
  Markup.inlineKeyboard([
    [Markup.button.callback('Активные заказы', 'admin_orders')],
    [Markup.button.callback('Сообщения клиентов', 'admin_support')],
  ]);
