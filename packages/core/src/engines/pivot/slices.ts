const sliceTime = 8;

const pause = () => new Promise<void>((resolve) => setTimeout(resolve));

export const runInSlices = <R>(work: Generator<void, R>, signal: AbortSignal): R | Promise<R> => {
  const runSlice = () => {
    const end = performance.now() + sliceTime;
    let step = work.next();
    while (!step.done && performance.now() < end) step = work.next();
    return step;
  };
  const runRest = async (): Promise<R> => {
    for (;;) {
      await pause();
      signal.throwIfAborted();
      const step = runSlice();
      if (step.done) return step.value;
    }
  };
  signal.throwIfAborted();
  const first = runSlice();
  return first.done ? first.value : runRest();
};
