/**
 * Order lifecycle. The warehouse is simulated: an order moves forward with time since it
 * was placed. Only "cancelled" is stored, because it is a user action.
 *
 *   placed ──2 min──▶ packed ──3 min──▶ shipped ──5 min──▶ delivered
 *      └────────── cancel (only while placed / packed) ──────────▶ cancelled
 */

export const ORDER_STAGES = [
  { id: 'placed', label: 'Placed', afterMinutes: 0 },
  { id: 'packed', label: 'Packed', afterMinutes: 2 },
  { id: 'shipped', label: 'Shipped', afterMinutes: 5 },
  { id: 'delivered', label: 'Delivered', afterMinutes: 10 },
];

export const ORDER_STATUS_LABELS = {
  placed: 'Placed',
  packed: 'Packed',
  shipped: 'Shipped',
  delivered: 'Delivered',
  cancelled: 'Cancelled',
};

const CANCELLABLE = ['placed', 'packed'];

/**
 * @returns {{ status: string, stageIndex: number, cancellable: boolean,
 *             nextStage: object|null, nextStageAt: number|null }}
 */
export function getOrderProgress(order, now = Date.now()) {
  if (order.status === 'cancelled') {
    return { status: 'cancelled', stageIndex: -1, cancellable: false, nextStage: null, nextStageAt: null };
  }
  const placedAt = new Date(order.createdAt).getTime();
  const minutes = (now - placedAt) / 60000;
  let stageIndex = 0;
  ORDER_STAGES.forEach((stage, index) => {
    if (minutes >= stage.afterMinutes) stageIndex = index;
  });
  const nextStage = ORDER_STAGES[stageIndex + 1] ?? null;
  const status = ORDER_STAGES[stageIndex].id;
  return {
    status,
    stageIndex,
    cancellable: CANCELLABLE.includes(status),
    nextStage,
    nextStageAt: nextStage ? placedAt + nextStage.afterMinutes * 60000 : null,
  };
}

/** Human readable "in 2 min" / "in 45 s". */
export function formatTimeLeft(targetTime, now = Date.now()) {
  const seconds = Math.max(0, Math.round((targetTime - now) / 1000));
  if (seconds >= 60) return `in ${Math.ceil(seconds / 60)} min`;
  return `in ${seconds} s`;
}
