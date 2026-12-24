export const createDrawGuard = () => {
  let pressedAt: number | undefined;
  let closedAt: number | undefined;
  return {
    press: ({ timeStamp }: Event) => {
      pressedAt = timeStamp;
    },
    close: (cause: Event | undefined) => {
      closedAt = cause?.timeStamp;
    },
    pressClosed: () => closedAt !== undefined && closedAt === pressedAt,
  };
};
