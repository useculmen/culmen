export const waitFor = async <T>(find: () => T | null | undefined, isWanted: () => boolean) => {
  for (;;) {
    const found = find();
    if (found || !isWanted()) return found;
    await new Promise((resolve) => setTimeout(resolve, 20));
  }
};
