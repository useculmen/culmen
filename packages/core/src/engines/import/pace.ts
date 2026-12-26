const slice = 10;

const pause = (): Promise<void> => {
  const { scheduler } = globalThis as { scheduler?: Partial<Pick<Scheduler, "yield">> };
  if (scheduler?.yield) return scheduler.yield();
  return new Promise((resolve) => {
    const { port1, port2 } = new MessageChannel();
    port1.addEventListener("message", () => {
      port1.close();
      resolve();
    });
    port1.start();
    port2.postMessage(null);
  });
};

export interface Pace {
  isDue: () => boolean;
  rest: () => Promise<void>;
}

export const createPace = (signal?: AbortSignal, onRest?: () => void): Pace => {
  let since = performance.now();
  return {
    isDue: () => performance.now() - since > slice,
    rest: async () => {
      onRest?.();
      await pause();
      signal?.throwIfAborted();
      since = performance.now();
    },
  };
};
