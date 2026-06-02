export const ORDER_FLOW = [
  'paid',
  'accepted',
  'in_preparation',
  'ready_for_pickup',
  'completed',
] as const;

export type WorkOrderStatus = (typeof ORDER_FLOW)[number];

export function canMoveOrder(from: string, to: string): boolean {
  if (to === 'cancelled') {
    return from !== 'completed';
  }

  const fromIndex = ORDER_FLOW.indexOf(from as WorkOrderStatus);
  const toIndex = ORDER_FLOW.indexOf(to as WorkOrderStatus);
  return fromIndex >= 0 && toIndex === fromIndex + 1;
}
