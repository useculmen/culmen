export const createTurns = () => {
  let turn = Promise.resolve();
  return () => {
    const { promise, resolve } = Promise.withResolvers<void>();
    const earlier = turn;
    turn = promise;
    return earlier.then(() => resolve);
  };
};
