export const loaderDelay = 300;
export const loaderMinimum = 300;

export const loaderRemaining = (elapsed: number) =>
  elapsed <= loaderDelay ? 0 : Math.max(0, loaderDelay + loaderMinimum - elapsed);
