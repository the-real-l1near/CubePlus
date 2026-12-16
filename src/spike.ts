export type SequenceCheck = { passed: boolean; expected: string[]; received: string[]; mismatchIndex: number };

export function normalizeMove(value: unknown): string {
  return String(value).trim().replace(/\s+/g, " ");
}

export function compareMoveSequence(expected: readonly unknown[], received: readonly unknown[]): SequenceCheck {
  const expectedMoves = expected.map(normalizeMove);
  const receivedMoves = received.map(normalizeMove);
  const mismatchIndex = expectedMoves.findIndex((move, index) => move !== receivedMoves[index]);
  const lengthMismatch = expectedMoves.length !== receivedMoves.length;
  return { passed: mismatchIndex === -1 && !lengthMismatch, expected: expectedMoves, received: receivedMoves, mismatchIndex: mismatchIndex === -1 ? (lengthMismatch ? Math.min(expectedMoves.length, receivedMoves.length) : -1) : mismatchIndex };
}

export function createMoveSession() {
  let moves: string[] = [];
  return { add(move: unknown) { moves.push(normalizeMove(move)); }, list() { return [...moves]; }, reset() { moves = []; } };
}
