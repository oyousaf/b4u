export const CART_UPDATED_EVENT = "cart-updated"
export const CART_SETTLED_EVENT = "cart-settled"

/**
 * Notify listeners (the basket badge/dropdown) that the basket changed.
 * Pass `delta` (e.g. +1 when adding, -2 when removing a qty-2 line) so the
 * badge can update instantly instead of waiting on a network round trip.
 * Call `notifyCartSettled()` once the request finishes so listeners can
 * reconcile with the server — reading it any earlier returns the old basket.
 * Rolling back a failed change passes `{ rollback: true }`: it corrects the
 * badge without starting another request.
 */
export function notifyCartUpdated(delta?: number, { rollback = false } = {}) {
  window.dispatchEvent(
    new CustomEvent(CART_UPDATED_EVENT, { detail: { delta, rollback } })
  )
}

/** The basket request behind an earlier `notifyCartUpdated` has finished (either way). */
export function notifyCartSettled() {
  window.dispatchEvent(new Event(CART_SETTLED_EVENT))
}
