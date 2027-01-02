export type Classed<P> = Omit<P, "class" | "render"> & { class?: string };
