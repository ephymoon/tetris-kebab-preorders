import { formatMoney } from '../../common/utils/money';

export function formatCart(cart: { items: Array<{ itemNameSnapshot: string; quantity: number; unitPriceSnapshot: number }> }) {
  if (!cart.items.length) {
    return 'Корзина пуста.';
  }
  const lines = cart.items.map((item) => `${item.itemNameSnapshot} x${item.quantity} - ${formatMoney(item.unitPriceSnapshot * item.quantity)}`);
  const total = cart.items.reduce((sum, item) => sum + item.unitPriceSnapshot * item.quantity, 0);
  return [`Корзина:`, ...lines, `Итого: ${formatMoney(total)}`].join('\n');
}

export function formatSlot(start: Date, end: Date) {
  return `${start.toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' })}-${end.toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' })}`;
}
