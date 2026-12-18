// Onboarding progress and the specialization are both written to the account's user metadata, and
// onboarding saves them moments apart. Writes run one at a time so neither can overwrite the other.
let tail: Promise<unknown> = Promise.resolve();

export function inMetadataOrder<T>(write: () => Promise<T>): Promise<T> {
  const result = tail.then(write);
  tail = result.catch(() => undefined);
  return result;
}
