export const replaySteps = (text: string, delay: number) => {
  const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
  return {
    steps: (text.match(calm ? /[^\n]*\n*/g : /\S+\s*/g) ?? []).filter(Boolean),
    every: calm ? delay * 10 : delay,
  };
};
