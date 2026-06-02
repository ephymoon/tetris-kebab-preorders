export function slotHasCapacity(capacity: number, reservedCount: number): boolean {
  return reservedCount < capacity;
}
