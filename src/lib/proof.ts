// Habit check-ins need a 1-minute spoken proof. Any screen can ask for one;
// the single <HabitProof /> dialog in the app layout listens and records it.
export type ProofRequest = { taskId: string; day: string; title: string };

/** Fixed length of a proof recording, in seconds. It can't be shortened or redone. */
export const PROOF_SECONDS = 60;

let pending: ProofRequest | null = null;
const listeners = new Set<() => void>();

export function requestProof(r: ProofRequest) {
  pending = r;
  listeners.forEach((l) => l());
}

export function currentProof() {
  return pending;
}

export function clearProof() {
  pending = null;
  listeners.forEach((l) => l());
}

export function subscribeProof(l: () => void) {
  listeners.add(l);
  return () => void listeners.delete(l);
}
