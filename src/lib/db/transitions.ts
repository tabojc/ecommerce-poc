/**
 * Canonical order state transitions for the restaurant vertical.
 *
 * MVP flow (manual payments, admin validates):
 *   pending → paid → in_kitchen → ready → delivered              (pickup)
 *                                      ↘ out_for_delivery → delivered (delivery)
 *
 * payment_review/rejected and shipped remain supported for legacy data/compatibility.
 *
 * Legacy states (from 001_initial.sql CHECK): pending, paid, shipped, delivered, cancelled
 * New restaurant states (validated in app layer only): payment_review, in_kitchen, ready, out_for_delivery
 *
 * Actor types per order_status_history.actor CHECK constraint:
 *   'customer' | 'operator' | 'kitchen' | 'system'
 */

export const VALID_TRANSITIONS: Record<string, string[]> = {
  pending: ['paid', 'payment_review', 'cancelled'],
  payment_review: ['paid', 'rejected'],
  paid: ['in_kitchen', 'cancelled'],
  in_kitchen: ['ready', 'cancelled'],
  ready: ['delivered', 'out_for_delivery', 'cancelled'],
  out_for_delivery: ['delivered', 'cancelled'],
  delivered: [],
  cancelled: [],
  rejected: [],
  // Legacy compatibility
  shipped: ['delivered', 'cancelled'],
};

/** Valid actors for order_status_history.actor CHECK constraint. */
export const VALID_ACTORS = ['customer', 'operator', 'kitchen', 'system'] as const;
export type ValidActor = (typeof VALID_ACTORS)[number];

export class InvalidOrderTransitionError extends Error {
  constructor(
    public readonly orderId: number,
    public readonly fromStatus: string,
    public readonly toStatus: string
  ) {
    super(
      `Invalid order status transition for order ${orderId}: ${fromStatus} → ${toStatus}. Valid from ${fromStatus}: ${VALID_TRANSITIONS[fromStatus]?.join(', ') ?? 'none'}`
    );
    this.name = 'InvalidOrderTransitionError';
  }
}

export class InvalidOrderActorError extends Error {
  constructor(
    public readonly orderId: number,
    public readonly actor: string
  ) {
    super(`Invalid actor for order ${orderId}: ${actor}. Valid actors: ${VALID_ACTORS.join(', ')}`);
    this.name = 'InvalidOrderActorError';
  }
}

/**
 * Validates that a status transition is allowed.
 * Returns true if valid, throws InvalidOrderTransitionError if invalid.
 */
export function validateTransition(fromStatus: string, toStatus: string): boolean {
  const allowed = VALID_TRANSITIONS[fromStatus];
  if (!allowed) {
    // Unknown fromStatus: allow but warn via error if someone tries to transition FROM unknown
    // This is permissive for future states not yet in the map.
    return true;
  }
  if (!allowed.includes(toStatus)) {
    throw new InvalidOrderTransitionError(0, fromStatus, toStatus); // orderId added by caller
  }
  return true;
}

/** Validates that an actor is allowed for order_status_history. */
export function validateActor(actor: string, orderId: number = 0): boolean {
  if (!VALID_ACTORS.includes(actor as ValidActor)) {
    throw new InvalidOrderActorError(orderId, actor);
  }
  return true;
}

/** Validates both transition and actor; throws with orderId context. */
export function validateStatusChange(
  orderId: number,
  fromStatus: string,
  toStatus: string,
  actor: string
): void {
  validateActor(actor, orderId);
  try {
    validateTransition(fromStatus, toStatus);
  } catch (e) {
    if (e instanceof InvalidOrderTransitionError) {
      throw new InvalidOrderTransitionError(orderId, fromStatus, toStatus);
    }
    throw e;
  }
}

/** Returns true if the status is a terminal state (no further transitions allowed). */
export function isTerminalStatus(status: string): boolean {
  const allowed = VALID_TRANSITIONS[status];
  return allowed === undefined || allowed.length === 0;
}

/** Returns all valid next statuses for a given status. */
export function getValidNextStatuses(status: string): string[] {
  return VALID_TRANSITIONS[status] ?? [];
}
