export async function whileOnlyWriter(
  name: string,
  write: (signal: AbortSignal) => Promise<void>,
  signal: AbortSignal,
): Promise<void> {
  try {
    await navigator.locks.request(name, { signal }, () => write(signal));
  } catch (error) {
    if (!signal.aborted) throw error;
  }
}
