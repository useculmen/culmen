export const classes = (...names: (string | undefined)[]) => names.filter(Boolean).join(" ");

export type Classed<P> = Omit<P, "className" | "render"> & { className?: string | undefined };
