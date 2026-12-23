import { describe, it, expect } from 'vitest';
import {
  VALID_TRANSITIONS,
  VALID_ACTORS,
  validateTransition,
  validateActor,
  validateStatusChange,
  isTerminalStatus,
  getValidNextStatuses,
  InvalidOrderTransitionError,
  InvalidOrderActorError,
} from './transitions';

describe('transitions.ts — canonical state machine', () => {
  describe('VALID_TRANSITIONS map', () => {
    it('defines the canonical restaurant flow', () => {
      expect(VALID_TRANSITIONS.pending).toEqual(['paid', 'payment_review', 'cancelled']);
      expect(VALID_TRANSITIONS.payment_review).toEqual(['paid', 'rejected']);
      expect(VALID_TRANSITIONS.paid).toEqual(['in_kitchen', 'cancelled']);
      expect(VALID_TRANSITIONS.in_kitchen).toEqual(['ready', 'cancelled']);
      expect(VALID_TRANSITIONS.ready).toEqual(['delivered', 'out_for_delivery', 'cancelled']);
      expect(VALID_TRANSITIONS.out_for_delivery).toEqual(['delivered', 'cancelled']);
      expect(VALID_TRANSITIONS.delivered).toEqual([]);
      expect(VALID_TRANSITIONS.cancelled).toEqual([]);
      expect(VALID_TRANSITIONS.rejected).toEqual([]);
    });

    it('includes legacy shipped state for backward compatibility', () => {
      expect(VALID_TRANSITIONS.shipped).toEqual(['delivered', 'cancelled']);
    });
  });

  describe('VALID_ACTORS', () => {
    it('matches the CHECK constraint in migration 003', () => {
      expect(VALID_ACTORS).toEqual(['customer', 'operator', 'kitchen', 'system']);
    });
  });

  describe('validateTransition', () => {
    it('allows valid transitions', () => {
      expect(validateTransition('pending', 'paid')).toBe(true);
      expect(validateTransition('pending', 'payment_review')).toBe(true);
      expect(validateTransition('pending', 'cancelled')).toBe(true);
      expect(validateTransition('paid', 'in_kitchen')).toBe(true);
      expect(validateTransition('in_kitchen', 'ready')).toBe(true);
      expect(validateTransition('ready', 'delivered')).toBe(true);
      expect(validateTransition('ready', 'out_for_delivery')).toBe(true);
      expect(validateTransition('out_for_delivery', 'delivered')).toBe(true);
    });

    it('rejects invalid transitions', () => {
      expect(() => validateTransition('pending', 'in_kitchen')).toThrow(
        InvalidOrderTransitionError
      );
      expect(() => validateTransition('ready', 'paid')).toThrow(InvalidOrderTransitionError);
      expect(() => validateTransition('paid', 'pending')).toThrow(InvalidOrderTransitionError);
      expect(() => validateTransition('delivered', 'cancelled')).toThrow(
        InvalidOrderTransitionError
      );
      expect(() => validateTransition('cancelled', 'pending')).toThrow(InvalidOrderTransitionError);
    });

    it('allows transitions from unknown status (permissive for future states)', () => {
      expect(validateTransition('unknown_state', 'anything')).toBe(true);
    });
  });

  describe('validateActor', () => {
    it('allows valid actors', () => {
      expect(validateActor('customer')).toBe(true);
      expect(validateActor('operator')).toBe(true);
      expect(validateActor('kitchen')).toBe(true);
      expect(validateActor('system')).toBe(true);
    });

    it('rejects invalid actors', () => {
      expect(() => validateActor('admin')).toThrow(InvalidOrderActorError);
      expect(() => validateActor('manager')).toThrow(InvalidOrderActorError);
      expect(() => validateActor('')).toThrow(InvalidOrderActorError);
    });
  });

  describe('validateStatusChange', () => {
    it('validates both transition and actor with orderId context', () => {
      expect(() => validateStatusChange(10, 'pending', 'paid', 'operator')).not.toThrow();
      expect(() => validateStatusChange(10, 'pending', 'payment_review', 'operator')).not.toThrow();
      expect(() => validateStatusChange(10, 'pending', 'cancelled', 'customer')).not.toThrow();
    });

    it('throws InvalidOrderTransitionError with orderId for invalid transition', () => {
      const attempt = () => validateStatusChange(42, 'pending', 'in_kitchen', 'operator');
      expect(attempt).toThrow(InvalidOrderTransitionError);
      try {
        attempt();
      } catch (e) {
        expect(e).toBeInstanceOf(InvalidOrderTransitionError);
        expect((e as InvalidOrderTransitionError).orderId).toBe(42);
        expect((e as InvalidOrderTransitionError).fromStatus).toBe('pending');
        expect((e as InvalidOrderTransitionError).toStatus).toBe('in_kitchen');
      }
    });

    it('throws InvalidOrderActorError with orderId for invalid actor', () => {
      const attempt = () => validateStatusChange(99, 'pending', 'payment_review', 'invalid_actor');
      expect(attempt).toThrow(InvalidOrderActorError);
      try {
        attempt();
      } catch (e) {
        expect(e).toBeInstanceOf(InvalidOrderActorError);
        expect((e as InvalidOrderActorError).orderId).toBe(99);
        expect((e as InvalidOrderActorError).actor).toBe('invalid_actor');
      }
    });
  });

  describe('isTerminalStatus', () => {
    it('returns true for terminal states', () => {
      expect(isTerminalStatus('delivered')).toBe(true);
      expect(isTerminalStatus('cancelled')).toBe(true);
      expect(isTerminalStatus('rejected')).toBe(true);
    });

    it('returns false for non-terminal states', () => {
      expect(isTerminalStatus('pending')).toBe(false);
      expect(isTerminalStatus('paid')).toBe(false);
      expect(isTerminalStatus('in_kitchen')).toBe(false);
    });
  });

  describe('getValidNextStatuses', () => {
    it('returns valid next statuses for known states', () => {
      expect(getValidNextStatuses('pending')).toEqual(['paid', 'payment_review', 'cancelled']);
      expect(getValidNextStatuses('paid')).toEqual(['in_kitchen', 'cancelled']);
    });

    it('returns empty array for unknown or terminal states', () => {
      expect(getValidNextStatuses('delivered')).toEqual([]);
      expect(getValidNextStatuses('unknown')).toEqual([]);
    });
  });
});
