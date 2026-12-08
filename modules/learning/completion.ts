/** A lesson counts as complete once 90% has been watched (Plan.md). */
export const COMPLETE_AT = 0.9;

/**
 * Decides completion from a progress report. When the server knows the
 * lesson's length, only the server's number is trusted, so a client can't
 * claim "ended" or a tiny duration to skip a lesson. The browser's figures
 * are used only for lessons whose length was never recorded.
 */
export function shouldComplete(input: {
  positionSeconds: number;
  serverDurationSeconds: number | null;
  clientDurationSeconds?: number;
  ended?: boolean;
}): boolean {
  const { positionSeconds, serverDurationSeconds, clientDurationSeconds, ended } = input;
  if (serverDurationSeconds && serverDurationSeconds > 0) {
    return positionSeconds / serverDurationSeconds >= COMPLETE_AT;
  }
  if (ended) return true;
  return Boolean(clientDurationSeconds && clientDurationSeconds > 0 && positionSeconds / clientDurationSeconds >= COMPLETE_AT);
}

