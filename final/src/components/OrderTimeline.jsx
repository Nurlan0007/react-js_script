import { formatTimeLeft, getOrderProgress, ORDER_STAGES, ORDER_STATUS_LABELS } from '../domain/orderStatus.js';

export function OrderStatusBadge({ order, now }) {
  const { status } = getOrderProgress(order, now);
  return <span className={`order-status order-${status}`}>{ORDER_STATUS_LABELS[status]}</span>;
}

/** Placed → Packed → Shipped → Delivered, updated live from the order time. */
export default function OrderTimeline({ order, now }) {
  const progress = getOrderProgress(order, now);

  if (progress.status === 'cancelled') {
    return (
      <p className="order-cancelled-note">
        Cancelled on {new Date(order.cancelledAt).toLocaleString()}. The items went back to stock.
      </p>
    );
  }

  return (
    <div>
      <ol className="order-timeline">
        {ORDER_STAGES.map((stage, index) => (
          <li
            key={stage.id}
            className={index < progress.stageIndex ? 'done' : index === progress.stageIndex ? 'current' : ''}
            aria-current={index === progress.stageIndex ? 'step' : undefined}
          >
            <span className="timeline-dot" aria-hidden="true" />
            <span>{stage.label}</span>
          </li>
        ))}
      </ol>
      {progress.nextStage && (
        <p className="muted small">
          {progress.nextStage.label} {formatTimeLeft(progress.nextStageAt, now)} (simulated warehouse)
        </p>
      )}
    </div>
  );
}
