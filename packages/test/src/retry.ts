export type Retry = <T>(run: () => T | Promise<T>, time?: number) => Promise<T>;

export const wait = (time: number) => new Promise((resolve) => setTimeout(resolve, time));

export const createRetry =
  (patience: number): Retry =>
  async (run, time = patience) => {
    const until = performance.now() + time;
    for (;;) {
      try {
        return await run();
      } catch (cause) {
        if (performance.now() > until) throw cause;
        await wait(30);
      }
    }
  };
